import { useEffect, useMemo, useRef, useState } from "react";
import "../coach/coach.css";
import {
  DIFFICULTIES, DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, SCORE_KEYS, SCORE_LABELS, scoreBand,
  type CoachEvaluation, type CoachLanguage, type CoachQuestion, type Difficulty, type QuestionType,
} from "../../shared/coach";
import { ROLES, bankQuestions } from "../coach/bank";
import { quickCheck } from "../coach/quickCheck";
import { cleanAnswer, fetchAiFeedback, fetchAiQuestions, quickCheckFits } from "../coach/api";
import { addEntry, clearHistory, loadHistory, mergeCloud, newEntryId, progressOf, recommendations, saveHistory, type HistoryEntry } from "../coach/history";
import { clearAccountHistory, loadFromAccount, saveToAccount } from "../coach/cloud";
import { TUTORIALS, tutorialById, type Tutorial } from "../coach/tutorials";
import { SpeechListener, getRecognitionCtor, type MicState } from "../live/speech";
import type { AuthSession } from "../lib/auth";
import { Icon } from "./ui";

type Tab = "practice" | "learn" | "progress";
type Phase = "setup" | "answer" | "feedback" | "summary";
type TypeChoice = QuestionType | "mixed";

const NOTICE_KEY = "interviewmate.coach.ai-notice.v1";
const TYPE_ORDER: TypeChoice[] = ["mixed", "intro", "hr", "behavioral", "situational", "technical"];
const TYPE_SHORT: Record<TypeChoice, string> = { mixed: "Mixed interview", intro: "Tell me about yourself", hr: "HR and motivation", behavioral: "Behavioral", situational: "Situational", technical: "Skills and tools" };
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

export default function InterviewCoach({ session, onBack, onAccount, onResumeSetup, initialTab = "practice" }: {
  session: AuthSession | null;
  onBack: () => void;
  onAccount: () => void;
  onResumeSetup: () => void;
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [phase, setPhase] = useState<Phase>("setup");
  const [role, setRole] = useState<string>(ROLES[0]);
  const [customRole, setCustomRole] = useState("");
  const [typeChoice, setTypeChoice] = useState<TypeChoice>("mixed");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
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
  const effectiveRole = role === "other" ? customRole.trim() || "Remote assistant" : role;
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

  function begin(list: CoachQuestion[]) {
    stopMic();
    setQuestions(list);
    setIndex(0);
    setAnswer("");
    setEvaluation(null);
    setSessionIds([]);
    setStartedAt(Date.now());
    setPhase("answer");
    setTab("practice");
  }

  function startBank() {
    setBanner(null);
    const list = typeChoice === "mixed" ? bankQuestions(effectiveRole, "mixed", difficulty) : shuffle(bankQuestions(effectiveRole, typeChoice, difficulty)).slice(0, 5);
    begin(list);
  }

  async function startAi(noticeAccepted = false) {
    if (aiNoticeRequired && !noticeOk && !noticeAccepted) { setPendingAi("questions"); setShowNotice(true); return; }
    setBanner(null);
    setBusy("questions");
    abort.current = new AbortController();
    const type: QuestionType = typeChoice === "mixed" ? "behavioral" : typeChoice;
    const avoid = history.filter((h) => h.type === type).slice(0, 12).map((h) => h.question);
    const result = await fetchAiQuestions({ role: effectiveRole, type, difficulty, count: 5, avoid, language }, abort.current.signal);
    setBusy("");
    if (result.ok) begin(result.value);
    else if (result.error.code !== "cancelled") setBanner({ kind: "warn", text: `${result.error.message} You can practise with the question bank instead.` });
  }

  function practiseTutorial(t: Tutorial) {
    setOpenTutorial(null);
    setTypeChoice(t.exercise.type);
    setBanner({ kind: "info", text: `Exercise from "${t.title}": ${t.exercise.instruction}` });
    begin([{ id: `tutorial-${t.id}`, text: t.exercise.question, type: t.exercise.type, difficulty, role: effectiveRole, lookFor: t.exercise.instruction, source: "bank" }]);
  }

  function practiseType(type: QuestionType) {
    setTypeChoice(type);
    setBanner(null);
    begin(shuffle(bankQuestions(effectiveRole, type, difficulty)).slice(0, 3));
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
    setEvaluation(null);
    setAnswer("");
    setBanner(null);
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setStartedAt(Date.now());
      setPhase("answer");
    } else setPhase("summary");
  }

  function retry() {
    setEvaluation(null);
    setAnswer("");
    setBanner({ kind: "info", text: "Second try: use the feedback, but say it in your own words." });
    setStartedAt(Date.now());
    setPhase("answer");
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
          <h2 id="cx-setup-title" ref={headingRef} tabIndex={-1}>Set up your practice</h2>
          <div className="cx-grid-2">
            <label className="cx-field">Job you're practising for
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                <option value="other">Other (type your own)</option>
              </select>
            </label>
            {role === "other" && <label className="cx-field">Job title<input value={customRole} onChange={(e) => setCustomRole(e.target.value)} maxLength={60} placeholder="e.g. Real estate assistant" /></label>}
            <fieldset className="cx-field">
              <legend>Difficulty</legend>
              <div className="cx-seg">{DIFFICULTIES.map((d) => <button key={d} type="button" aria-pressed={difficulty === d} className={difficulty === d ? "on" : ""} onClick={() => setDifficulty(d)}>{DIFFICULTY_LABELS[d]}</button>)}</div>
            </fieldset>
          </div>
          <fieldset className="cx-field">
            <legend>Question type</legend>
            <div className="cx-chips">{TYPE_ORDER.map((t) => <button key={t} type="button" aria-pressed={typeChoice === t} className={typeChoice === t ? "on" : ""} onClick={() => setTypeChoice(t)}>{TYPE_SHORT[t]}</button>)}</div>
            <small className="cx-help">{typeChoice === "mixed" ? "One question of each type, like a real interview." : typeChoice === "behavioral" ? "\"Tell me about a time…\" Use STAR (see Learn)." : typeChoice === "situational" ? "\"What would you do if…\" Give clear steps." : typeChoice === "intro" ? "Present, past, future. About one minute." : typeChoice === "hr" ? "Why this job, salary, hours, strengths and weaknesses." : "How you'd do the real work, and which tools."}</small>
          </fieldset>
          <fieldset className="cx-field">
            <legend>Feedback language</legend>
            <div className="cx-seg">{(["english", "taglish"] as CoachLanguage[]).map((l) => <button key={l} type="button" aria-pressed={language === l} className={language === l ? "on" : ""} onClick={() => setLanguage(l)}>{l === "english" ? "English" : "Taglish"}</button>)}</div>
            <small className="cx-help">Questions and the example answer stay in English, like a real interview.</small>
          </fieldset>
          <div className="cx-start">
            <button className="cx-btn cx-btn-primary cx-btn-lg" type="button" onClick={startBank}><Icon name="play" size={16} /> Start practice</button>
            <button className="cx-btn cx-btn-lg" type="button" onClick={() => void startAi()} disabled={busy === "questions" || aiReady === false} aria-describedby="cx-ai-q-help">
              {busy === "questions" ? <><span className="cx-spin" aria-hidden="true" /> Writing questions…</> : <><Icon name="spark" size={16} /> Fresh AI questions</>}
            </button>
            {busy === "questions" && <button className="cx-link" type="button" onClick={() => { abort.current?.abort(); setBusy(""); }}>Cancel</button>}
          </div>
          <p id="cx-ai-q-help" className="cx-help">
            {aiReady === null ? "Checking the AI coach…" : aiReady ? "\"Start practice\" uses our question bank. \"Fresh AI questions\" asks Gemini for new ones. Both get AI feedback." : "The AI coach isn't connected on this deployment, so feedback uses the quick check (simple rules, not AI)."}
          </p>
          <div className="cx-mini-cards">
            <button type="button" onClick={() => setTab("learn")}><Icon name="book" size={18} /><span><b>New to interviews?</b>Read "How to answer using STAR" first.</span></button>
            <button type="button" onClick={onResumeSetup}><Icon name="file" size={18} /><span><b>Practise with your resume</b>Questions built from your background and a job post.</span></button>
            {!session && <button type="button" onClick={onAccount}><Icon name="user" size={18} /><span><b>Save progress to your account</b>Free account. Your scores follow you to any device.</span></button>}
          </div>
        </section>
      )}

      {tab === "practice" && phase === "answer" && question && (
        <section className="cx-panel cx-q" aria-labelledby="cx-q-title">
          <div className="cx-q-meta">
            <span className="cx-pill">{QUESTION_TYPE_LABELS[question.type]}</span>
            <span className="cx-pill soft">{DIFFICULTY_LABELS[question.difficulty]}</span>
            <span className="cx-pill soft">{question.source === "ai" ? "AI question" : "Question bank"}</span>
            <span className="cx-count">Question {index + 1} of {questions.length}</span>
          </div>
          <h2 id="cx-q-title" ref={headingRef} tabIndex={-1} className="cx-question">“{question.text}”</h2>
          {question.lookFor && <details className="cx-look"><summary>What the interviewer listens for</summary><p>{question.lookFor}</p></details>}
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
        <Feedback evaluation={evaluation} question={question} answer={answer} headingRef={headingRef} last={index + 1 >= questions.length} onRetry={retry} onNext={next} />
      )}

      {tab === "practice" && phase === "summary" && (
        <section className="cx-panel" aria-labelledby="cx-sum-title">
          <h2 id="cx-sum-title" ref={headingRef} tabIndex={-1}>Session complete</h2>
          {sessionEntries.length ? <>
            <p className="cx-lede">You answered {sessionEntries.length} question{sessionEntries.length === 1 ? "" : "s"}. Average score: <b>{Math.round(sessionEntries.reduce((s, e) => s + e.overall, 0) / sessionEntries.length)}/100</b>.</p>
            <ul className="cx-list">{sessionEntries.map((e) => <li key={e.id}><span className={`cx-score-dot is-${scoreBand(e.overall).tone}`}>{e.overall}</span><span><b>{e.question}</b><small>Focus next: {e.topTip || "keep practising"}</small></span></li>)}</ul>
          </> : <p className="cx-lede">You skipped every question. That's okay. Try again when you're ready.</p>}
          <div className="cx-row">
            <button className="cx-btn cx-btn-primary" type="button" onClick={() => setPhase("setup")}>Practise again</button>
            <button className="cx-btn" type="button" onClick={() => setTab("progress")}>See my progress</button>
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
              </li>
            ))}</ul>
            <button className="cx-link cx-danger" type="button" onClick={wipe}><Icon name="trash" size={14} /> Delete practice history</button>
          </>}
        </section>
      )}
    </main>
  );
}

function Feedback({ evaluation, question, answer, headingRef, last, onRetry, onNext }: {
  evaluation: CoachEvaluation;
  question: CoachQuestion;
  answer: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  last: boolean;
  onRetry: () => void;
  onNext: () => void;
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

      <div className="cx-row">
        <button className="cx-btn" type="button" onClick={onRetry}><Icon name="refresh" size={16} /> Try this question again</button>
        <button className="cx-btn cx-btn-primary" type="button" onClick={onNext}>{last ? "Finish session" : "Next question"} <Icon name="arrow" size={16} /></button>
      </div>
      {evaluation.source === "ai" && <p className="cx-help">AI feedback can be wrong. Quotes are checked against your answer before they're shown.</p>}
    </section>
  );
}
