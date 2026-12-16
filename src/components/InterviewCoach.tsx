import { useEffect, useMemo, useRef, useState } from "react";
import "../coach/coach.css";
import {
  DIFFICULTIES, DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, SCORE_KEYS, SCORE_LABELS, scoreBand,
  type CoachEvaluation, type CoachLanguage, type CoachQuestion, type Difficulty, type QuestionType,
} from "../../shared/coach";
import { ROLES, bankQuestions } from "../coach/bank";
import { quickCheck } from "../coach/quickCheck";
import { cleanAnswer, fetchAiFeedback, fetchAiQuestions, quickCheckFits } from "../coach/api";
import { addEntry, clearHistory, deleteEntry, loadHistory, mergeCloud, newEntryId, progressOf, recommendations, saveHistory, type HistoryEntry } from "../coach/history";
import { clearAccountHistory, deleteAccountEntry, loadFromAccount, saveToAccount } from "../coach/cloud";
import { FORMATS, FORMAT_LABEL, formatQuestions, nextLevel, type FormatId } from "../coach/formats";
import { followUpFor } from "../coach/followup";
import { addDebrief, buildDebrief, compareWithPrevious, deleteDebrief, loadDebriefs, type DebriefRecord } from "../coach/debrief";
import { decodeQuestion } from "../live/intents";
import { buildLocalExtract } from "../lib/localCareerCoach";
import { goalById, goalQuestions } from "../goals/goals";
import { TUTORIALS, tutorialById, type Tutorial } from "../coach/tutorials";
import { SpeechListener, getRecognitionCtor, type MicState } from "../live/speech";
import type { AuthSession } from "../lib/auth";
import { Icon } from "./ui";

type Tab = "practice" | "learn" | "progress";
type Phase = "setup" | "answer" | "feedback" | "summary";
type FormatChoice = FormatId | "goal";

const NOTICE_KEY = "interviewmate.coach.ai-notice.v1";
/** The stored question type an AI question is written as, for each format. */
const AI_TYPE: Record<FormatId, QuestionType> = { mixed: "behavioral", intro: "intro", hr: "hr", recruiter: "hr", salary: "hr", behavioral: "behavioral", situational: "situational", discovery: "situational", technical: "technical" };
/** A blank profile, so Tagalog explanations of practice questions don't borrow anyone's details. */
const BLANK_PROFILE = buildLocalExtract({ resumeText: "", jobText: "", extraSources: [] });
const wordsIn = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function readNotice(): boolean {
  try { return localStorage.getItem(NOTICE_KEY) === "yes"; } catch { return false; }
}

export default function InterviewCoach({ session, onBack, onAccount, onResumeSetup, onGoals, goalId, initialTab = "practice" }: {
  session: AuthSession | null;
  onBack: () => void;
  onAccount: () => void;
  onResumeSetup: () => void;
  /** Opens the job goal workspace. */
  onGoals?: () => void;
  /** Practise for one saved job goal: its questions, and reports kept with that goal only. */
  goalId?: string;
  initialTab?: Tab;
}) {
  const goal = useMemo(() => goalById(goalId), [goalId]);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [phase, setPhase] = useState<Phase>("setup");
  const [role, setRole] = useState<string>(ROLES[0]);
  const [customRole, setCustomRole] = useState("");
  const [format, setFormat] = useState<FormatChoice>(goal ? "goal" : "mixed");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [adaptive, setAdaptive] = useState(true);
  const [level, setLevel] = useState<Difficulty>("beginner");
  const [levelNote, setLevelNote] = useState("");
  const [skipped, setSkipped] = useState(0);
  const [debriefs, setDebriefs] = useState<DebriefRecord[]>(loadDebriefs);
  const [report, setReport] = useState<DebriefRecord | null>(null);
  const [sessionFormat, setSessionFormat] = useState<FormatChoice>("mixed");
  const [language, setLanguage] = useState<CoachLanguage>("english");
  const [questions, setQuestions] = useState<CoachQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [interim, setInterim] = useState("");
  const [busy, setBusy] = useState<"" | "questions" | "feedback">("");
  const [evaluation, setEvaluation] = useState<CoachEvaluation | null>(null);
  const [banner, setBanner] = useState<{ kind: "info" | "warn" | "error"; text: string } | null>(null);
  const [noticeOk, setNoticeOk] = useState(readNotice);
  const [showNotice, setShowNotice] = useState(false);
  // What the person asked for when the notice stopped them, so accepting it carries straight on.
  const [pendingAi, setPendingAi] = useState<"questions" | "feedback" | null>(null);
  const [aiReady, setAiReady] = useState<boolean | null>(null);
  const [aiNoticeRequired, setAiNoticeRequired] = useState(true);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [openTutorial, setOpenTutorial] = useState<Tutorial | null>(null);
  const [cloudState, setCloudState] = useState<"off" | "loading" | "on" | "error">(session ? "loading" : "off");
  const [mic, setMic] = useState<MicState>("idle");
  const [startedAt, setStartedAt] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const listener = useRef<SpeechListener | null>(null);
  const abort = useRef<AbortController | null>(null);
  const answerRef = useRef<HTMLTextAreaElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const micSupported = useMemo(() => Boolean(getRecognitionCtor()), []);
  const effectiveRole = format === "goal" && goal ? (goal.title.trim() || "Remote assistant").slice(0, 60) : role === "other" ? customRole.trim() || "Remote assistant" : role;
  const question = questions[index];

  // Is the AI coach connected on this deployment? (A static preview has no server.)
  useEffect(() => {
    fetch("/api/status").then((r) => r.json()).then((data) => {
      setAiReady(Boolean(data?.coach?.ai ?? data?.aiConfigured));
      setAiNoticeRequired(data?.coach?.noticeRequired !== false);
    }).catch(() => setAiReady(false));
  }, []);

  // Signed-in members: bring in score summaries saved in their account.
  useEffect(() => {
    let live = true;
    if (!session) { setCloudState("off"); return; }
    setCloudState("loading");
    loadFromAccount(session).then((cloud) => {
      if (!live) return;
      if (!cloud) { setCloudState("error"); return; }
      setHistory((local) => { const merged = mergeCloud(local, cloud); saveHistory(merged); return merged; });
      setCloudState("on");
    });
    return () => { live = false; };
  }, [session?.user.id]);

  useEffect(() => () => { listener.current?.dispose(); abort.current?.abort(); }, []);

  useEffect(() => {
    if (phase !== "answer") return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => { headingRef.current?.focus(); }, [phase, index, tab, openTutorial?.id]);

  function stopMic() {
    listener.current?.dispose();
    listener.current = null;
    setInterim("");
    setMic("idle");
  }

  function toggleMic() {
    if (listener.current) { stopMic(); return; }
    const l = new SpeechListener({
      onInterim: (t) => setInterim(t),
      onFinal: (t) => { setAnswer((a) => (a ? `${a.trim()} ${t}` : t)); setInterim(""); },
      onState: (state, message) => {
        setMic(state);
        if (state === "denied" || state === "error" || state === "unsupported") {
          setBanner({ kind: "warn", text: message || "The microphone isn't available. You can type your answer instead." });
          listener.current = null;
        }
      },
    }, "en-PH");
    listener.current = l;
    l.start();
  }

  function begin(list: CoachQuestion[], sessionKind: FormatChoice = format) {
    stopMic();
    setQuestions(list);
    setIndex(0);
    setAnswer("");
    setEvaluation(null);
    setSessionIds([]);
    setSkipped(0);
    setReport(null);
    setLevel(difficulty);
    setLevelNote("");
    setSessionFormat(sessionKind);
    setStartedAt(Date.now());
    setPhase("answer");
    setTab("practice");
  }

  function startBank() {
    setBanner(null);
    if (format === "goal") {
      if (!goal) return;
      const list = goalQuestions(goal).map((q): CoachQuestion => ({ id: `goal-${goal.id}-${q.id}`, text: q.text, type: q.type, difficulty, role: effectiveRole, lookFor: q.lookFor, source: "bank", format: "goal" }));
      begin(list.length > 6 ? [list[0], ...shuffle(list.slice(1)).slice(0, 5)] : list);
      return;
    }
    const list = format === "mixed" ? formatQuestions("mixed", effectiveRole, difficulty) : shuffle(formatQuestions(format, effectiveRole, difficulty)).slice(0, 5);
    begin(list);
  }

  async function startAi(noticeAccepted = false) {
    if (aiNoticeRequired && !noticeOk && !noticeAccepted) { setPendingAi("questions"); setShowNotice(true); return; }
    setBanner(null);
    setBusy("questions");
    abort.current = new AbortController();
    const type: QuestionType = format === "goal" ? "behavioral" : AI_TYPE[format];
    const avoid = history.filter((h) => h.type === type).slice(0, 12).map((h) => h.question);
    const result = await fetchAiQuestions({ role: effectiveRole, type, difficulty, count: 5, avoid, language }, abort.current.signal);
    setBusy("");
    if (result.ok) begin(result.value);
    else if (result.error.code !== "cancelled") setBanner({ kind: "warn", text: `${result.error.message} You can practise with the question bank instead.` });
  }

  function practiseTutorial(t: Tutorial) {
    setOpenTutorial(null);
    setBanner({ kind: "info", text: `Exercise from "${t.title}": ${t.exercise.instruction}` });
    begin([{ id: `tutorial-${t.id}`, text: t.exercise.question, type: t.exercise.type, difficulty, role: effectiveRole, lookFor: t.exercise.instruction, source: "bank" }], t.exercise.type);
  }

  function practiseType(type: QuestionType) {
    setFormat(type);
    setBanner(null);
    begin(shuffle(bankQuestions(effectiveRole, type, difficulty)).slice(0, 3), type);
  }

  function practiseFormat(next: FormatId, level: Difficulty) {
    setFormat(next);
    setDifficulty(level);
    setBanner(null);
    const role = format === "goal" ? ROLES[0] : effectiveRole;
    const list = next === "mixed" ? formatQuestions("mixed", role, level) : shuffle(formatQuestions(next, role, level)).slice(0, 5);
    stopMic();
    setQuestions(list);
    setIndex(0);
    setAnswer("");
    setEvaluation(null);
    setSessionIds([]);
    setSkipped(0);
    setReport(null);
    setLevel(level);
    setLevelNote("");
    setSessionFormat(next);
    setStartedAt(Date.now());
    setPhase("answer");
    setTab("practice");
  }

  function record(evaluationResult: CoachEvaluation) {
    if (!question) return;
    const entry: HistoryEntry = {
      id: newEntryId(),
      at: new Date().toISOString(),
      role: effectiveRole,
      type: question.type,
      difficulty: question.difficulty,
      question: question.text,
      answer: answer.trim(),
      overall: evaluationResult.overall,
      scores: evaluationResult.scores,
      topTip: evaluationResult.improve[0]?.point ?? "",
      source: evaluationResult.source,
      evaluation: evaluationResult,
      goalId: sessionFormat === "goal" && goal ? goal.id : undefined,
      format: question.format,
    };
    setHistory(addEntry(entry));
    setSessionIds((ids) => [...ids, entry.id]);
    if (session) {
      void saveToAccount(session, entry).then((ok) => {
        if (!ok) return;
        setHistory((list) => { const next = list.map((e) => (e.id === entry.id ? { ...e, synced: true } : e)); saveHistory(next); return next; });
      });
    }
  }

  function showQuick(reason?: string) {
    if (!question) return;
    const result = quickCheck(question.text, answer, question.type);
    setEvaluation(result);
    record(result);
    setPhase("feedback");
    setBanner(reason ? { kind: "warn", text: `${reason} Showing a quick check instead (simple rules, not AI).` } : { kind: "info", text: "Quick check: simple rules in your browser, not AI." });
  }

  async function getFeedback(forceQuick = false, noticeAccepted = false) {
    if (!question) return;
    stopMic();
    if (wordsIn(answer) < 5) { setBanner({ kind: "error", text: "Write or say at least one full sentence first." }); answerRef.current?.focus(); return; }
    if (forceQuick || aiReady === false) { showQuick(aiReady === false && !forceQuick ? "The AI coach isn't connected on this site." : undefined); return; }
    if (aiNoticeRequired && !noticeOk && !noticeAccepted) { setPendingAi("feedback"); setShowNotice(true); return; }
    setBanner(null);
    setBusy("feedback");
    abort.current = new AbortController();
    const cleaned = cleanAnswer(answer);
    const result = await fetchAiFeedback({ role: effectiveRole, type: question.type, difficulty: question.difficulty, question: question.text, answer: cleaned.text, language }, abort.current.signal);
    setBusy("");
    if (result.ok) {
      setEvaluation(result.value);
      record(result.value);
      setPhase("feedback");
      if (cleaned.removed) setBanner({ kind: "info", text: `We removed ${cleaned.removed} contact detail${cleaned.removed === 1 ? "" : "s"} (like an email or phone number) before sending your answer.` });
      return;
    }
    if (result.error.code === "cancelled") return;
    if (quickCheckFits(result.error.code)) showQuick(result.error.message);
    else setBanner({ kind: "error", text: result.error.message });
  }

  function acceptNotice() {
    try { localStorage.setItem(NOTICE_KEY, "yes"); } catch { /* remembered for this visit only */ }
    setNoticeOk(true);
    setShowNotice(false);
    const pending = pendingAi;
    setPendingAi(null);
    if (pending === "feedback") void getFeedback(false, true);
    else if (pending === "questions") void startAi(true);
  }

  function next() {
    stopMic();
    if (phase === "answer") setSkipped((n) => n + 1);
    // Adaptive difficulty: after a scored answer, the next bank question moves up or down a level.
    let list = questions;
    let note = "";
    if (adaptive && evaluation && phase === "feedback") {
      const newLevel = nextLevel(level, evaluation.overall);
      const upcoming = questions[index + 1];
      if (newLevel !== level) {
        setLevel(newLevel);
        // Only questions from the bank are swapped; job-goal, lesson and follow-up questions stay as they are.
        const swappable = upcoming && upcoming.source === "bank" && upcoming.difficulty !== newLevel && !/^(goal|tutorial|fu)-/.test(upcoming.id);
        if (swappable) {
          const kind: FormatId = upcoming.format && upcoming.format !== "mixed" && upcoming.format in FORMAT_LABEL ? upcoming.format as FormatId : upcoming.type;
          const used = new Set(questions.map((q) => q.text));
          const replacement = formatQuestions(kind, upcoming.role, newLevel).find((q) => q.type === upcoming.type && !used.has(q.text));
          if (replacement) {
            list = questions.map((q, i) => (i === index + 1 ? replacement : q));
            note = DIFFICULTIES.indexOf(newLevel) > DIFFICULTIES.indexOf(level)
              ? `Strong answer, so this question is a level harder (${DIFFICULTY_LABELS[newLevel]}).`
              : `This question is a level easier (${DIFFICULTY_LABELS[newLevel]}), to build your confidence.`;
          }
        }
      }
    }
    setQuestions(list);
    setLevelNote(note);
    setEvaluation(null);
    setAnswer("");
    setBanner(null);
    if (index + 1 < list.length) {
      setIndex(index + 1);
      setStartedAt(Date.now());
      setPhase("answer");
    } else setPhase("summary");
  }

  /** Puts the interviewer's follow-up straight after this question. */
  function answerFollowUp(fu: CoachQuestion) {
    stopMic();
    setQuestions((list) => [...list.slice(0, index + 1), fu, ...list.slice(index + 1)]);
    setEvaluation(null);
    setAnswer("");
    setBanner(null);
    setLevelNote("");
    setIndex(index + 1);
    setStartedAt(Date.now());
    setPhase("answer");
  }

  function retry() {
    setEvaluation(null);
    setAnswer("");
    setBanner({ kind: "info", text: "Second try: use the feedback, but say it in your own words." });
    setStartedAt(Date.now());
    setPhase("answer");
  }

  async function removeEntry(entry: HistoryEntry) {
    if (!window.confirm(`Delete this answer from your history?\n\n"${entry.question}"`)) return;
    setHistory(deleteEntry(entry.id));
    if (session && entry.synced) {
      const ok = await deleteAccountEntry(session, entry.id);
      if (!ok) setBanner({ kind: "warn", text: "Deleted on this device, but we couldn't reach your account to delete the saved score. Try again later." });
    }
  }

  function removeReport(record: DebriefRecord) {
    if (!window.confirm("Delete this interview report? Your answers stay in your history.")) return;
    setDebriefs(deleteDebrief(record.id));
    if (report?.id === record.id) setReport(null);
  }

  async function wipe() {
    if (!window.confirm(session ? "Delete your practice history on this device and in your account?" : "Delete your practice history on this device?")) return;
    clearHistory();
    setHistory([]);
    if (session) {
      const ok = await clearAccountHistory(session);
      if (!ok) setBanner({ kind: "warn", text: "History on this device was deleted, but we couldn't reach your account to delete the saved scores. Try again later." });
    }
  }

  // The automatic debrief: built once when a session ends, saved on this device.
  useEffect(() => {
    if (phase !== "summary" || report) return;
    const byQuestion = new Map<string, HistoryEntry>();
    for (const entry of history.filter((h) => sessionIds.includes(h.id)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) byQuestion.set(entry.question, entry);
    const record = buildDebrief([...byQuestion.values()], { role: effectiveRole, format: sessionFormat === "goal" ? "goal" : (sessionFormat as FormatId), difficulty, goalId: sessionFormat === "goal" ? goal?.id : undefined, goalTitle: sessionFormat === "goal" ? goal?.title : undefined, skipped });
    if (record) { setReport(record); setDebriefs(addDebrief(record)); }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const decoded = useMemo(() => (question ? decodeQuestion(question.text, BLANK_PROFILE) : null), [question?.text]); // eslint-disable-line react-hooks/exhaustive-deps
  const followUp = useMemo(() => (question && evaluation && phase === "feedback" ? followUpFor(question, answer, evaluation) : null), [question, evaluation, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownDebriefs = goal ? debriefs.filter((d) => d.goalId === goal.id) : debriefs;
  const progress = useMemo(() => progressOf(history), [history]);
  const recs = useMemo(() => recommendations(progress), [progress]);
  const elapsed = Math.max(0, Math.round((now - startedAt) / 1000));
  const sessionEntries = history.filter((h) => sessionIds.includes(h.id));

  return (
    <main className="cx">
      <header className="cx-head">
        <button className="cx-back" type="button" onClick={onBack}><Icon name="back" size={16} /> Home</button>
        <div className="cx-head-copy">
          <p className="cx-kicker"><span aria-hidden="true" /> Interview coach</p>
          <h1>Practise interviews. Get feedback that teaches.</h1>
          <p className="cx-lede">Answer real interview questions for remote jobs. The coach reads your answer and explains what worked, what to fix, why, and how, in simple words.</p>
        </div>
        <div className="cx-head-art" aria-hidden="true"><span className="cx-orb" /><span className="cx-card-float a">“As a result…” <b>+12</b></span><span className="cx-card-float b">STAR <i>✓✓✓</i>○</span></div>
      </header>

      <nav className="cx-tabs" role="tablist" aria-label="Interview coach">
        {(["practice", "learn", "progress"] as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => { setTab(t); setOpenTutorial(null); }}>
            <Icon name={t === "practice" ? "mic" : t === "learn" ? "book" : "chart"} size={16} />
            {t === "practice" ? "Practice" : t === "learn" ? <>Learn<span className="cx-tab-extra">&nbsp;(12 lessons)</span></> : `Progress${history.length ? ` (${history.length})` : ""}`}
          </button>
        ))}
      </nav>

      {banner && <div className={`cx-banner is-${banner.kind}`} role={banner.kind === "error" ? "alert" : "status"}>{banner.text}<button type="button" aria-label="Dismiss message" onClick={() => setBanner(null)}><Icon name="x" size={14} /></button></div>}

      {showNotice && (
        <section className="cx-notice" role="dialog" aria-modal="false" aria-labelledby="cx-notice-title">
          <h2 id="cx-notice-title"><Icon name="shield" size={18} /> Before you use the AI coach</h2>
          <ul>
            <li>Your practice answer is sent to <b>Google Gemini</b> to be reviewed. This site uses Gemini's free tier, where Google may use what you send to improve its products.</li>
            <li>We remove emails, phone numbers, IDs and links before sending. Still, <b>don't type your full name, address, or any client's private information</b>.</li>
            <li>The AI can make mistakes. Use the feedback as coaching, not as a final judgment.</li>
            <li>Prefer not to? The <b>quick check</b> runs only in your browser (simple rules, not AI).</li>
          </ul>
          <div className="cx-row">
            <button className="cx-btn cx-btn-primary" type="button" onClick={acceptNotice}>I understand, use the AI coach</button>
            <button className="cx-btn" type="button" onClick={() => { setShowNotice(false); setPendingAi(null); if (phase === "answer") void getFeedback(true); }}>Use quick check instead</button>
          </div>
        </section>
      )}

      {tab === "practice" && phase === "setup" && (
        <section className="cx-panel" aria-labelledby="cx-setup-title">
          <h2 id="cx-setup-title" ref={headingRef} tabIndex={-1}>Set up your mock interview</h2>
          {goal && (
            <div className="cx-goal-card">
              <Icon name="briefcase" size={18} />
              <span><b>Practising for: {goal.title}{goal.company ? ` at ${goal.company}` : ""}</b><small>Questions come from this job's description{goal.resume ? " and the resume saved with it" : ""}. Reports are kept with this goal only.</small></span>
              {onGoals && <button className="cx-link" type="button" onClick={onGoals}>Open the goal</button>}
            </div>
          )}
          <div className="cx-grid-2">
            {format !== "goal" && <label className="cx-field">VA role you're practising for
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                <option value="other">Other (type your own)</option>
              </select>
            </label>}
            {format !== "goal" && role === "other" && <label className="cx-field">Job title<input value={customRole} onChange={(e) => setCustomRole(e.target.value)} maxLength={60} placeholder="e.g. Podcast assistant" /></label>}
            <fieldset className="cx-field">
              <legend>Starting difficulty</legend>
              <div className="cx-seg">{DIFFICULTIES.map((d) => <button key={d} type="button" aria-pressed={difficulty === d} className={difficulty === d ? "on" : ""} onClick={() => setDifficulty(d)}>{DIFFICULTY_LABELS[d]}</button>)}</div>
              <label className="cx-check"><input type="checkbox" checked={adaptive} onChange={(e) => setAdaptive(e.target.checked)} /> Adjust the level as I answer</label>
            </fieldset>
          </div>
          <fieldset className="cx-field">
            <legend>Interview format</legend>
            <div className="cx-chips">
              {goal && <button type="button" aria-pressed={format === "goal"} className={format === "goal" ? "on" : ""} onClick={() => setFormat("goal")}>This job's questions</button>}
              {FORMATS.map((f) => <button key={f.id} type="button" aria-pressed={format === f.id} className={format === f.id ? "on" : ""} onClick={() => setFormat(f.id)}>{f.label}</button>)}
            </div>
            <small className="cx-help">{format === "goal" ? "Questions from the job description and resume saved with this goal, one at a time." : FORMATS.find((f) => f.id === format)?.help}</small>
          </fieldset>
          <fieldset className="cx-field">
            <legend>Feedback language</legend>
            <div className="cx-seg">{(["english", "taglish"] as CoachLanguage[]).map((l) => <button key={l} type="button" aria-pressed={language === l} className={language === l ? "on" : ""} onClick={() => setLanguage(l)}>{l === "english" ? "English" : "Taglish"}</button>)}</div>
            <small className="cx-help">Questions and the example answer stay in English, like a real interview.</small>
          </fieldset>
          <div className="cx-start">
            <button className="cx-btn cx-btn-primary cx-btn-lg" type="button" onClick={startBank}><Icon name="play" size={16} /> Start practice</button>
            <button className="cx-btn cx-btn-lg" type="button" onClick={() => void startAi()} disabled={busy === "questions" || aiReady === false || format === "goal"} aria-describedby="cx-ai-q-help">
              {busy === "questions" ? <><span className="cx-spin" aria-hidden="true" /> Writing questions…</> : <><Icon name="spark" size={16} /> Fresh AI questions</>}
            </button>
            {busy === "questions" && <button className="cx-link" type="button" onClick={() => { abort.current?.abort(); setBusy(""); }}>Cancel</button>}
          </div>
          <p id="cx-ai-q-help" className="cx-help">
            {aiReady === null ? "Checking the AI coach…" : aiReady ? "\"Start practice\" uses our question bank. \"Fresh AI questions\" asks Gemini for new ones. Both get AI feedback." : "The AI coach isn't connected on this deployment, so feedback uses the quick check (simple rules, not AI)."}
          </p>
          <p className="cx-help">The coach asks one question at a time. Type your answer or speak it. After each answer you get feedback and sometimes a follow-up question, and at the end an interview report. Never claim work you haven't done: say "practice project" when it was practice.</p>
          <div className="cx-mini-cards">
            {!goal && onGoals && <button type="button" onClick={onGoals}><Icon name="briefcase" size={18} /><span><b>Practise for a real job post</b>Save a job goal and get questions from its description.</span></button>}
            <button type="button" onClick={() => setTab("learn")}><Icon name="book" size={18} /><span><b>New to interviews?</b>Read "How to answer using STAR" first.</span></button>
            <button type="button" onClick={onResumeSetup}><Icon name="file" size={18} /><span><b>Practise with your resume</b>Questions built from your background and a job post.</span></button>
            {!session && <button type="button" onClick={onAccount}><Icon name="user" size={18} /><span><b>Save progress to your account</b>Free account. Your scores follow you to any device.</span></button>}
          </div>
        </section>
      )}

      {tab === "practice" && phase === "answer" && question && (
        <section className="cx-panel cx-q" aria-labelledby="cx-q-title">
          <div className="cx-q-meta">
            <span className="cx-pill">{question.id.startsWith("fu-") ? "Follow-up" : question.format && question.format !== "goal" && question.format in FORMAT_LABEL ? FORMAT_LABEL[question.format as FormatId] : QUESTION_TYPE_LABELS[question.type]}</span>
            <span className="cx-pill soft">{DIFFICULTY_LABELS[question.difficulty]}</span>
            <span className="cx-pill soft">{question.format === "goal" ? "From your job goal" : question.source === "ai" ? "AI question" : "Question bank"}</span>
            <span className="cx-count">Question {index + 1} of {questions.length}</span>
          </div>
          <h2 id="cx-q-title" ref={headingRef} tabIndex={-1} className="cx-question">“{question.text}”</h2>
          {levelNote && <p className="cx-level-note" role="status">{levelNote}</p>}
          {question.lookFor && <details className="cx-look"><summary>What the interviewer listens for</summary><p>{question.lookFor}</p></details>}
          {decoded && <details className="cx-look cx-tl" lang="tl"><summary>Ipaliwanag sa Tagalog</summary><p><b>{decoded.typeTl}.</b> {decoded.meaningTl}</p>{decoded.tip && <p><b>Tip:</b> {decoded.tip}</p>}{decoded.words.length > 0 && <p className="cx-tl-words">{decoded.words.map((w) => <span key={w.en}><b lang="en">{w.en}</b> = {w.tl}</span>)}</p>}<p className="cx-help" lang="en">Answer in English, like a real interview. This explanation is written by simple rules, not AI.</p></details>}
          <label className="cx-field cx-answer">
            <span className="cx-answer-label">Your answer <small>{wordsIn(answer)} words · {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}</small></span>
            <textarea ref={answerRef} value={answer} onChange={(e) => setAnswer(e.target.value)} rows={8} maxLength={2500} placeholder="Type your answer here, or tap “Speak my answer” and talk. Aim for about one minute (80 to 150 words)." />
          </label>
          {interim && <p className="cx-interim" aria-live="polite">{interim}…</p>}
          <div className="cx-row cx-answer-actions">
            {micSupported && <button type="button" className={`cx-btn ${listener.current ? "cx-btn-rec" : ""}`} onClick={toggleMic} aria-pressed={Boolean(listener.current)}>
              <Icon name={listener.current ? "stop" : "mic"} size={16} />{listener.current ? (mic === "requesting" ? "Allow the microphone…" : mic === "reconnecting" ? "Reconnecting…" : "Stop speaking") : "Speak my answer"}
            </button>}
            <button type="button" className="cx-btn cx-btn-primary" onClick={() => getFeedback()} disabled={busy === "feedback"}>
              {busy === "feedback" ? <><span className="cx-spin" aria-hidden="true" /> Reading your answer…</> : <><Icon name="spark" size={16} /> Get feedback</>}
            </button>
            <button type="button" className="cx-link" onClick={() => getFeedback(true)} disabled={busy === "feedback"}>Quick check only</button>
            <button type="button" className="cx-link" onClick={next} disabled={busy === "feedback"}>Skip</button>
          </div>
          {busy === "feedback" && <p className="cx-help" role="status">The AI coach is reading your answer. This usually takes 5 to 15 seconds. <button className="cx-link" type="button" onClick={() => { abort.current?.abort(); setBusy(""); }}>Cancel</button></p>}
        </section>
      )}

      {tab === "practice" && phase === "feedback" && evaluation && question && (
        <Feedback evaluation={evaluation} question={question} answer={answer} headingRef={headingRef} last={index + 1 >= questions.length} onRetry={retry} onNext={next} followUp={followUp} onFollowUp={answerFollowUp} adaptiveNote={!adaptive || nextLevel(level, evaluation.overall) === level ? "" : DIFFICULTIES.indexOf(nextLevel(level, evaluation.overall)) > DIFFICULTIES.indexOf(level) ? "Strong answer: the next bank question moves up a level." : "The next bank question moves down a level, to build your confidence."} />
      )}

      {tab === "practice" && phase === "summary" && (
        <section className="cx-panel" aria-labelledby="cx-sum-title">
          <h2 id="cx-sum-title" ref={headingRef} tabIndex={-1}>Interview report</h2>
          {report ? <>
            <DebriefView record={report} comparison={compareWithPrevious(report, debriefs)} onLesson={(id) => { const t = tutorialById(id); if (t) { setTab("learn"); setOpenTutorial(t); } }} />
            <ul className="cx-list">{sessionEntries.map((e) => <li key={e.id}><span className={`cx-score-dot is-${scoreBand(e.overall).tone}`}>{e.overall}</span><span><b>{e.question}</b><small>Focus next: {e.topTip || "keep practising"}</small></span></li>)}</ul>
          </> : <p className="cx-lede">You skipped every question, so there is no report this time. That's okay. Try again when you're ready.</p>}
          <div className="cx-row">
            {report && report.format !== "goal" && <button className="cx-btn cx-btn-primary" type="button" onClick={() => practiseFormat(report.nextSession.format, report.nextSession.difficulty)}>Start the suggested next session</button>}
            <button className={`cx-btn${report && report.format !== "goal" ? "" : " cx-btn-primary"}`} type="button" onClick={() => setPhase("setup")}>Practise again</button>
            <button className="cx-btn" type="button" onClick={() => setTab("progress")}>See all reports</button>
            {goal && onGoals && <button className="cx-btn" type="button" onClick={onGoals}>Back to my job goal</button>}
          </div>
        </section>
      )}

      {tab === "learn" && !openTutorial && (
        <section className="cx-panel" aria-labelledby="cx-learn-title">
          <h2 id="cx-learn-title" ref={headingRef} tabIndex={-1}>Interview Learning Center</h2>
          <p className="cx-lede">Twelve short lessons for beginners. Each one has steps, a weak and a strong example, and an exercise you can practise right away.</p>
          <div className="cx-lessons">
            {TUTORIALS.map((t, i) => (
              <button key={t.id} type="button" className="cx-lesson" onClick={() => setOpenTutorial(t)}>
                <span className="cx-lesson-n">{String(i + 1).padStart(2, "0")}</span>
                <span><b>{t.title}</b><small>{t.summary}</small><em>{t.minutes} min read</em></span>
                <Icon name="arrow" size={16} />
              </button>
            ))}
          </div>
        </section>
      )}

      {tab === "learn" && openTutorial && (
        <article className="cx-panel cx-reader" aria-labelledby="cx-reader-title">
          <button className="cx-link" type="button" onClick={() => setOpenTutorial(null)}><Icon name="back" size={14} /> All lessons</button>
          <p className="cx-kicker"><span aria-hidden="true" /> Lesson · {openTutorial.minutes} min</p>
          <h2 id="cx-reader-title" ref={headingRef} tabIndex={-1}>{openTutorial.title}</h2>
          <p className="cx-lede">{openTutorial.summary}</p>
          <ol className="cx-steps">{openTutorial.steps.map((s) => <li key={s.title}><b>{s.title}</b><p>{s.body}</p></li>)}</ol>
          {openTutorial.example && (
            <section className="cx-example" aria-label="Example answers">
              <p className="cx-example-q">Question: “{openTutorial.example.question}”</p>
              <div className="cx-grid-2">
                <div className="cx-weak"><b>Weak answer</b><p>“{openTutorial.example.weak}”</p></div>
                <div className="cx-strong"><b>Strong answer</b><p>“{openTutorial.example.strong}”</p></div>
              </div>
              <p className="cx-why"><b>Why:</b> {openTutorial.example.why}</p>
            </section>
          )}
          <section className="cx-takeaways" aria-label="Remember"><b>Remember</b><ul>{openTutorial.takeaways.map((k) => <li key={k}><Icon name="check" size={14} />{k}</li>)}</ul></section>
          <section className="cx-exercise">
            <b>Exercise</b>
            <p>{openTutorial.exercise.instruction}</p>
            <p className="cx-example-q">“{openTutorial.exercise.question}”</p>
            <button className="cx-btn cx-btn-primary" type="button" onClick={() => practiseTutorial(openTutorial)}><Icon name="mic" size={16} /> Practise this now</button>
          </section>
          {(() => {
            const i = TUTORIALS.findIndex((t) => t.id === openTutorial.id);
            const nextT = TUTORIALS[i + 1];
            return nextT ? <button className="cx-next-lesson" type="button" onClick={() => setOpenTutorial(nextT)}>Next lesson: <b>{nextT.title}</b> <Icon name="arrow" size={14} /></button> : null;
          })()}
        </article>
      )}

      {tab === "progress" && (
        <section className="cx-panel" aria-labelledby="cx-prog-title">
          <h2 id="cx-prog-title" ref={headingRef} tabIndex={-1}>Your progress</h2>
          <p className="cx-help">
            {session ? (cloudState === "on" ? "Scores are saved on this device and in your account. Your answer text stays on this device." : cloudState === "loading" ? "Loading scores from your account…" : "Saved on this device. We couldn't reach your account just now.") : <>Saved on this device only. <button className="cx-link" type="button" onClick={onAccount}>Sign in</button> to keep your scores in your account.</>}
          </p>
          {progress.answers === 0 ? (
            <div className="cx-empty"><Icon name="chart" size={28} /><b>No practice yet</b><p>Answer your first question and your scores, strongest skill and next steps appear here.</p><button className="cx-btn cx-btn-primary" type="button" onClick={() => { setTab("practice"); setPhase("setup"); }}>Start practising</button></div>
          ) : <>
            <div className="cx-stats">
              <div><small>Answers</small><b>{progress.answers}</b></div>
              <div><small>Practice days</small><b>{progress.sessions}</b></div>
              <div><small>Average</small><b>{progress.average}<i>/100</i></b></div>
              <div><small>Best</small><b>{progress.best}<i>/100</i></b></div>
            </div>
            <div className="cx-grid-2">
              <div className="cx-card">
                <h3>{progress.recentScores.length > 1 ? `Last ${progress.recentScores.length} scores` : "Your first score"} {progress.trend && <span className={`cx-trend is-${progress.trend}`}>{progress.trend === "up" ? "▲ improving" : progress.trend === "down" ? "▼ dipped" : "steady"}</span>}</h3>
                <div className="cx-bars" role="img" aria-label={`Recent scores: ${progress.recentScores.join(", ")}`}>{progress.recentScores.map((s, i) => <span key={i} style={{ height: `${Math.max(6, s)}%` }} className={`is-${scoreBand(s).tone}`} />)}</div>
              </div>
              <div className="cx-card">
                <h3>Skills (average out of 10)</h3>
                {progress.skillAverages && SCORE_KEYS.map((k) => <div key={k} className="cx-skill"><span>{SCORE_LABELS[k].name}{k === progress.strongest ? " · strongest" : k === progress.weakest ? " · focus" : ""}</span><i><em style={{ width: `${progress.skillAverages![k] * 10}%` }} /></i><b>{progress.skillAverages![k]}</b></div>)}
              </div>
            </div>
          </>}
          {shownDebriefs.length > 0 && <>
            <h3 className="cx-sub">Interview reports{goal ? ` for ${goal.title}` : ""} ({shownDebriefs.length})</h3>
            <ul className="cx-list cx-reports">{shownDebriefs.slice(0, 20).map((d) => (
              <li key={d.id}>
                <span className={`cx-score-dot is-${scoreBand(d.overall).tone}`}>{d.overall}</span>
                <details>
                  <summary><b>{d.goalTitle ? `${d.goalTitle} · job questions` : `${d.role} · ${d.format === "goal" ? "job questions" : FORMAT_LABEL[d.format as FormatId] ?? d.format}`}</b><small>{new Date(d.at).toLocaleDateString("en-PH", { dateStyle: "medium" })} · {d.answered} answered · {DIFFICULTY_LABELS[d.difficulty]}</small></summary>
                  <DebriefView record={d} comparison={compareWithPrevious(d, debriefs)} onLesson={(id) => { const t = tutorialById(id); if (t) { setTab("learn"); setOpenTutorial(t); } }} />
                </details>
                <button className="cx-icon-btn" type="button" aria-label={`Delete the report from ${new Date(d.at).toLocaleDateString("en-PH", { dateStyle: "medium" })}`} onClick={() => removeReport(d)}><Icon name="trash" size={14} /></button>
              </li>
            ))}</ul>
          </>}
          <div className="cx-card cx-recs">
            <h3>Your next steps</h3>
            <ul>{recs.map((r) => <li key={r.text}><span>{r.text}</span><span className="cx-row">{r.tutorialId && <button className="cx-link" type="button" onClick={() => { const t = tutorialById(r.tutorialId!); if (t) { setTab("learn"); setOpenTutorial(t); } }}>Read the lesson</button>}{r.practice && <button className="cx-link" type="button" onClick={() => practiseType(r.practice!.type)}>Practise now</button>}</span></li>)}</ul>
          </div>
          {history.length > 0 && <>
            <h3 className="cx-sub">History</h3>
            <ul className="cx-list">{history.slice(0, 40).map((e) => (
              <li key={e.id}>
                <span className={`cx-score-dot is-${scoreBand(e.overall).tone}`}>{e.overall}</span>
                <details>
                  <summary><b>{e.question}</b><small>{new Date(e.at).toLocaleDateString("en-PH", { dateStyle: "medium" })} · {QUESTION_TYPE_LABELS[e.type]} · {e.source === "ai" ? "AI coach" : "Quick check"}{session && e.synced ? " · saved to account" : ""}</small></summary>
                  {e.answer && <p className="cx-hist-answer"><b>Your answer:</b> {e.answer}</p>}
                  {e.evaluation ? <><p><b>Top fix:</b> {e.evaluation.improve[0]?.point} {e.evaluation.improve[0]?.how}</p><p><b>Better answer:</b> {e.evaluation.betterAnswer}</p></> : e.topTip ? <p><b>Top fix:</b> {e.topTip}</p> : null}
                </details>
                <button className="cx-icon-btn" type="button" aria-label={`Delete this answer: ${e.question}`} onClick={() => void removeEntry(e)}><Icon name="trash" size={14} /></button>
              </li>
            ))}</ul>
            <button className="cx-link cx-danger" type="button" onClick={wipe}><Icon name="trash" size={14} /> Delete practice history</button>
          </>}
        </section>
      )}
    </main>
  );
}

function Feedback({ evaluation, question, answer, headingRef, last, onRetry, onNext, followUp, onFollowUp, adaptiveNote }: {
  evaluation: CoachEvaluation;
  question: CoachQuestion;
  answer: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  last: boolean;
  onRetry: () => void;
  onNext: () => void;
  followUp: CoachQuestion | null;
  onFollowUp: (q: CoachQuestion) => void;
  adaptiveNote: string;
}) {
  const band = scoreBand(evaluation.overall);
  const circumference = 2 * Math.PI * 44;
  const isStory = question.type === "behavioral" || question.type === "situational";
  return (
    <section className="cx-panel cx-fb" aria-labelledby="cx-fb-title">
      <div className="cx-fb-top">
        <div className={`cx-ring is-${band.tone}`} role="img" aria-label={`Overall score ${evaluation.overall} out of 100: ${band.label}`}>
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" className="track" /><circle cx="50" cy="50" r="44" className="value" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - evaluation.overall / 100)} /></svg>
          <span><b>{evaluation.overall}</b><small>/100</small></span>
        </div>
        <div>
          <p className="cx-kicker"><span aria-hidden="true" /> {evaluation.source === "ai" ? "AI coach feedback" : "Quick check (not AI)"}</p>
          <h2 id="cx-fb-title" ref={headingRef} tabIndex={-1}>{band.label}</h2>
          <p className="cx-lede">{evaluation.verdict}</p>
        </div>
      </div>

      <div className="cx-skills">{SCORE_KEYS.map((k) => (
        <div key={k} className="cx-skill" title={SCORE_LABELS[k].help}><span>{SCORE_LABELS[k].name}</span><i><em style={{ width: `${evaluation.scores[k] * 10}%` }} /></i><b>{evaluation.scores[k]}/10</b></div>
      ))}</div>

      {evaluation.star && isStory && (
        <div className="cx-star" aria-label="STAR check">
          {(["situation", "task", "action", "result"] as const).map((p) => <span key={p} className={evaluation.star![p] ? "ok" : "miss"}>{evaluation.star![p] ? <Icon name="check" size={13} /> : "○"} {p[0].toUpperCase() + p.slice(1)}</span>)}
          <small>STAR = Situation, Task, Action, Result. Missing parts are the quickest win.</small>
        </div>
      )}

      {evaluation.didWell.length > 0 && <div className="cx-card cx-good">
        <h3><Icon name="check" size={16} /> What you did well</h3>
        <ul>{evaluation.didWell.map((d) => <li key={d.point}><p>{d.point}</p><q>{d.quote}</q></li>)}</ul>
      </div>}

      <div className="cx-card cx-fix">
        <h3><Icon name="spark" size={16} /> What to improve</h3>
        <ol>{evaluation.improve.map((d) => <li key={d.point}>
          <p className="cx-fix-point">{d.point}</p>
          {d.quote && <q>{d.quote}</q>}
          <p><b>Why:</b> {d.why}</p>
          <p><b>How:</b> {d.how}</p>
        </li>)}</ol>
      </div>

      {evaluation.grammarFixes.length > 0 && <div className="cx-card">
        <h3>Wording fixes</h3>
        <ul className="cx-gfix">{evaluation.grammarFixes.map((g) => <li key={g.original}><s>{g.original}</s><span aria-hidden="true">→</span><b>{g.better}</b></li>)}</ul>
      </div>}

      <div className="cx-card cx-better">
        <h3>{evaluation.source === "ai" ? "A better version of your answer" : "A stronger shape to follow"}</h3>
        <p>{evaluation.betterAnswer}</p>
        <small>{evaluation.source === "ai" ? "Words in [brackets] are details only you know. Never claim something that isn't true." : "Fill in the [brackets] with your own true details."}</small>
      </div>

      {evaluation.nextStep && <p className="cx-next"><b>Next step:</b> {evaluation.nextStep}</p>}
      <details className="cx-look"><summary>Your answer</summary><p className="cx-hist-answer">{answer}</p></details>
      {followUp && (
        <div className="cx-card cx-followup">
          <h3><Icon name="mic" size={16} /> The interviewer follows up</h3>
          <p className="cx-example-q">“{followUp.text}”</p>
          <button className="cx-btn" type="button" onClick={() => onFollowUp(followUp)}>Answer the follow-up</button>
        </div>
      )}
      {adaptiveNote && <p className="cx-help">{adaptiveNote}</p>}

      <div className="cx-row">
        <button className="cx-btn" type="button" onClick={onRetry}><Icon name="refresh" size={16} /> Try this question again</button>
        <button className="cx-btn cx-btn-primary" type="button" onClick={onNext}>{last ? "Finish session" : "Next question"} <Icon name="arrow" size={16} /></button>
      </div>
      {evaluation.source === "ai" && <p className="cx-help">AI feedback can be wrong. Quotes are checked against your answer before they're shown.</p>}
      <p className="cx-help">Scores are coaching estimates to help you improve. They don't predict whether you'll be hired.</p>
    </section>
  );
}

function Delta({ value, unit = "" }: { value: number; unit?: string }) {
  if (!value) return <span className="cx-delta">no change</span>;
  return <span className={`cx-delta ${value > 0 ? "is-up" : "is-down"}`}>{value > 0 ? "▲ +" : "▼ "}{value}{unit}</span>;
}

/** The automatic interview report: scores, strongest and weakest answers, misses and what to do next. */
function DebriefView({ record, comparison, onLesson }: { record: DebriefRecord; comparison: ReturnType<typeof compareWithPrevious>; onLesson: (id: string) => void }) {
  const band = scoreBand(record.overall);
  return (
    <div className="cx-debrief">
      <div className="cx-stats">
        <div><small>Overall</small><b>{record.overall}<i>/100</i></b><span className={`cx-band is-${band.tone}`}>{band.label}</span></div>
        <div><small>Communication</small><b>{record.communication}<i>/10</i></b></div>
        <div><small>Answered</small><b>{record.answered}</b>{record.skipped > 0 && <span className="cx-band">{record.skipped} skipped</span>}</div>
        <div><small>Compared with last time</small><b>{comparison ? <Delta value={comparison.overall} /> : <span className="cx-delta">first report</span>}</b></div>
      </div>
      <div className="cx-card">
        <h3>Skills (average out of 10)</h3>
        {SCORE_KEYS.map((k) => {
          const change = comparison?.skills.find((s) => s.key === k)?.change ?? 0;
          return <div key={k} className="cx-skill" title={SCORE_LABELS[k].help}><span>{SCORE_LABELS[k].name}</span><i><em style={{ width: `${record.scores[k] * 10}%` }} /></i><b>{record.scores[k]}</b>{comparison && <Delta value={change} />}</div>;
        })}
      </div>
      <div className="cx-grid-2">
        {record.strongest && <div className="cx-card cx-good"><h3><Icon name="check" size={16} /> Strongest answer</h3><p>“{record.strongest.question}”</p><small>{record.strongest.overall}/100</small></div>}
        {record.weakest && <div className="cx-card cx-fix"><h3><Icon name="spark" size={16} /> Answer to redo first</h3><p>“{record.weakest.question}”</p><small>{record.weakest.overall}/100</small></div>}
      </div>
      {record.missed.length > 0 && <div className="cx-card"><h3>Missed opportunities</h3><ul>{record.missed.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      {record.suggestions.length > 0 && <div className="cx-card"><h3>How to improve</h3><ul>{record.suggestions.map((m) => <li key={m}>{m}</li>)}</ul></div>}
      <div className="cx-card cx-recs">
        <h3>Recommended next</h3>
        <ul>
          {record.lessons.map((l) => <li key={l.id}><span>Lesson: {l.title}</span><button className="cx-link" type="button" onClick={() => onLesson(l.id)}>Read it</button></li>)}
          {record.practise.map((q) => <li key={q}><span>Practise: “{q}”</span></li>)}
          <li><span>{record.nextSession.text}</span></li>
        </ul>
      </div>
      <p className="cx-help">{record.source === "ai" ? "Scored by the AI coach." : record.source === "mixed" ? "Scored partly by the AI coach and partly by the quick check." : "Scored by the quick check: simple rules in your browser, not AI."} These are coaching estimates, not a prediction of whether you'll be hired. Saved on this device only.</p>
    </div>
  );
}
