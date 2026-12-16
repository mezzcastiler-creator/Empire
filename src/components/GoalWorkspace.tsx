import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { TRACKS } from "../academy/catalog";
import { QUESTION_TYPE_LABELS, scoreBand } from "../../shared/coach";
import { LIMITS } from "../../shared/types";
import {
  GOAL_LIMITS, GOAL_STATUSES, PREP_CHECKLIST, goalNextSteps, goalQuestions, goalReadiness, goalSkills, loadGoals, maskedResume, newDocId, newGoal, removeGoal, saveGoals,
  type GoalPractice, type GoalStatus, type JobGoal, type NextAction,
} from "../goals/goals";
import { deleteDebrief, loadDebriefs, type DebriefRecord } from "../coach/debrief";
import { deleteEntry, loadHistory, type HistoryEntry } from "../coach/history";
import { checkJobPost, todayIso, addDays, type Application } from "../careers/logic";
import { KEYS, downloadText, readStored, uid, writeStored } from "../careers/storage";
import { CopyButton, Icon } from "./ui";
import "../goals/goals.css";

type Tab = "overview" | "job" | "prepare" | "practice" | "docs";
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "job", label: "Job & resume" },
  { id: "prepare", label: "Prepare" },
  { id: "practice", label: "Practice & reports" },
  { id: "docs", label: "Documents" },
];

const trackTitle = (id: string) => TRACKS.find((t) => t.id === id)?.title ?? "VA Academy";
const dateOf = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { dateStyle: "medium" });

function practiceFor(goalId: string, history: HistoryEntry[], debriefs: DebriefRecord[]): GoalPractice {
  const answers = history.filter((h) => h.goalId === goalId);
  const recent = answers.slice(0, 6).map((h) => h.overall);
  return { answers: answers.length, average: recent.length ? Math.round(recent.reduce((s, n) => s + n, 0) / recent.length) : null, reports: debriefs.filter((d) => d.goalId === goalId).length };
}

/**
 * Job Goal Workspace: one place per job the person is preparing for. Each goal keeps its own job
 * post, resume, skills check, questions, practice, reports and documents, saved on this device only.
 */
export function GoalWorkspace({ initialGoalId, onBack, onPractise, onInterviewSetup, onOpenTrack, onTools }: {
  initialGoalId?: string;
  onBack: () => void;
  onPractise: (goalId: string) => void;
  onInterviewSetup: (goal: JobGoal) => void;
  onOpenTrack: (trackId: string) => void;
  onTools: (tool: "tracker" | "safety" | "portfolio") => void;
}) {
  const [goals, setGoals] = useState<JobGoal[]>(loadGoals);
  const [openId, setOpenId] = useState<string | null>(initialGoalId && goals.some((g) => g.id === initialGoalId) ? initialGoalId : null);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [debriefs, setDebriefs] = useState<DebriefRecord[]>(loadDebriefs);
  const [saveError, setSaveError] = useState(false);
  const topRef = useRef<HTMLElement>(null);
  const goal = goals.find((g) => g.id === openId) ?? null;

  useEffect(() => { topRef.current?.scrollIntoView({ block: "start" }); }, [openId]);

  function commit(next: JobGoal[]) {
    setGoals(next);
    setSaveError(!saveGoals(next));
  }
  function update(id: string, patch: Partial<JobGoal>) {
    commit(goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: new Date().toISOString() } : g)));
  }
  function create(input: { title: string; company: string; jobUrl: string; jobText: string }) {
    const g = newGoal(input);
    commit([g, ...goals]);
    setOpenId(g.id);
  }
  function remove(target: JobGoal) {
    if (!window.confirm(`Delete "${target.title}"?\n\nThis removes its job description, saved resume, documents, checklist and interview reports from this device. Your general practice scores stay.`)) return;
    const result = removeGoal(target.id);
    setDebriefs(loadDebriefs());
    setHistory(loadHistory());
    setGoals(result.goals);
    setSaveError(!result.saved);
    setOpenId(null);
  }

  return (
    <main className="tools-page light-surface gw" ref={topRef}>
      {!goal ? <>
        <button className="btn btn-text tools-back" onClick={onBack}><Icon name="back" size={16} /> Back</button>
        <header className="tools-head">
          <p className="eyebrow">Job goals</p>
          <h1>One workspace for <em>every job you want.</em></h1>
          <p className="lede">Save a job post, add your resume, and get a skills check, practice questions and interview reports for that job only. Nothing from one goal is mixed into another.</p>
        </header>
        {saveError && <p className="tools-warn" role="alert">This browser didn't let us save. Your goals may be lost when you close the page (private mode or full storage).</p>}
        <GoalList goals={goals} history={history} debriefs={debriefs} onOpen={setOpenId} />
        {goals.length < GOAL_LIMITS.goals ? <NewGoalForm onCreate={create} first={!goals.length} /> : <p className="tools-muted">You have {GOAL_LIMITS.goals} goals, the most this device keeps. Delete one you no longer need to add another.</p>}
        <p className="tools-muted gw-privacy"><Icon name="shield" size={14} /> Saved only in this browser. Nothing here is sent to a server or an AI. Clearing your browser data deletes it.</p>
      </> : (
        <GoalDetail
          key={goal.id}
          goal={goal}
          practice={practiceFor(goal.id, history, debriefs)}
          history={history.filter((h) => h.goalId === goal.id)}
          debriefs={debriefs.filter((d) => d.goalId === goal.id)}
          saveError={saveError}
          onAllGoals={() => setOpenId(null)}
          onUpdate={(patch) => update(goal.id, patch)}
          onDelete={() => remove(goal)}
          onPractise={() => onPractise(goal.id)}
          onInterviewSetup={() => onInterviewSetup(goal)}
          onOpenTrack={onOpenTrack}
          onTools={onTools}
          onDeleteEntry={(id) => { deleteEntry(id); setHistory(loadHistory()); }}
          onDeleteReport={(id) => { deleteDebrief(id); setDebriefs(loadDebriefs()); }}
        />
      )}
    </main>
  );
}

function GoalList({ goals, history, debriefs, onOpen }: { goals: JobGoal[]; history: HistoryEntry[]; debriefs: DebriefRecord[]; onOpen: (id: string) => void }) {
  if (!goals.length) return null;
  return (
    <section className="tools-panel" aria-labelledby="gw-list-title">
      <h2 id="gw-list-title">Your job goals ({goals.length})</h2>
      <div className="gw-cards">{goals.map((g) => {
        const r = goalReadiness(g, practiceFor(g.id, history, debriefs));
        return (
          <button key={g.id} className="gw-card" onClick={() => onOpen(g.id)}>
            <span className="gw-card-score" aria-hidden="true">{r.score}</span>
            <span className="gw-card-body"><b>{g.title}</b><small>{g.company || "Company not added"} · {g.status}</small><small>Preparation estimate {r.score}/100 · {r.band}</small></span>
            <Icon name="arrow" size={16} />
          </button>
        );
      })}</div>
    </section>
  );
}

function NewGoalForm({ onCreate, first }: { onCreate: (input: { title: string; company: string; jobUrl: string; jobText: string }) => void; first: boolean }) {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [jobText, setJobText] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    onCreate({ title, company, jobUrl, jobText });
  }
  return (
    <form className="tools-panel tools-form tools-form-grid" onSubmit={submit} aria-labelledby="gw-new-title">
      <h2 id="gw-new-title" className="tools-span">{first ? "Add your first job goal" : "Add another job goal"}</h2>
      <label>Job title<input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={GOAL_LIMITS.title} placeholder="e.g. Social Media VA" /></label>
      <label>Company or client (optional)<input value={company} onChange={(e) => setCompany(e.target.value)} maxLength={GOAL_LIMITS.company} placeholder="e.g. Sunny Bakes Co." /></label>
      <label className="tools-span">Link to the job post (optional)<input type="url" value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} maxLength={GOAL_LIMITS.url} placeholder="https://" /></label>
      <label className="tools-span">Job description<textarea rows={6} value={jobText} onChange={(e) => setJobText(e.target.value)} maxLength={LIMITS.jobChars} placeholder="Paste the full job post: duties, requirements and tools. It stays on this device." /></label>
      <div className="tools-row tools-span"><button className="btn btn-primary" type="submit"><Icon name="plus" size={15} /> Create job goal</button><span className="tools-muted">You can add your resume next.</span></div>
    </form>
  );
}

function GoalDetail({ goal, practice, history, debriefs, saveError, onAllGoals, onUpdate, onDelete, onPractise, onInterviewSetup, onOpenTrack, onTools, onDeleteEntry, onDeleteReport }: {
  goal: JobGoal;
  practice: GoalPractice;
  history: HistoryEntry[];
  debriefs: DebriefRecord[];
  saveError: boolean;
  onAllGoals: () => void;
  onUpdate: (patch: Partial<JobGoal>) => void;
  onDelete: () => void;
  onPractise: () => void;
  onInterviewSetup: () => void;
  onOpenTrack: (trackId: string) => void;
  onTools: (tool: "tracker" | "safety" | "portfolio") => void;
  onDeleteEntry: (id: string) => void;
  onDeleteReport: (id: string) => void;
}) {
  const [tab, setTab] = useState<Tab>(goal.jobText.trim() ? "overview" : "job");
  const readiness = goalReadiness(goal, practice);
  const steps = goalNextSteps(goal, practice);

  function addToTracker() {
    const apps = readStored<Application[]>(KEYS.applications, []);
    if (goal.applicationId && apps.some((a) => a.id === goal.applicationId)) { onTools("tracker"); return; }
    const app: Application = { id: uid(), role: goal.title, where: goal.company, link: goal.jobUrl, applied: todayIso(), status: goal.status === "Preparing" ? "Saved" : goal.status === "Interviewing" ? "Interview" : goal.status === "Offer" ? "Offer" : "Applied", followUp: addDays(todayIso(), 5), notes: "Added from a job goal." };
    writeStored(KEYS.applications, [app, ...apps]);
    onUpdate({ applicationId: app.id });
  }

  function act(step: NextAction) {
    if (step.kind === "job" || step.kind === "resume") setTab("job");
    else if (step.kind === "lesson" && step.track) onOpenTrack(step.track);
    else if (step.kind === "practice") onPractise();
    else if (step.kind === "checklist") setTab("prepare");
    else if (step.kind === "tracker") addToTracker();
  }

  return <>
    <button className="btn btn-text tools-back" onClick={onAllGoals}><Icon name="back" size={16} /> All job goals</button>
    <header className="tools-tool-head gw-head">
      <span className="tools-card-icon"><Icon name="briefcase" size={22} /></span>
      <div>
        <p className="eyebrow">Job goal</p>
        <h1>{goal.title}</h1>
        <p className="tools-muted">{goal.company || "Company not added"}{goal.jobUrl && <> · <a href={goal.jobUrl} target="_blank" rel="noopener noreferrer nofollow">Job post</a></>}</p>
      </div>
      <label className="gw-status">Status
        <select value={goal.status} onChange={(e) => onUpdate({ status: e.target.value as GoalStatus })}>{GOAL_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </label>
    </header>
    {saveError && <p className="tools-warn" role="alert">This browser didn't let us save your last change (private mode or full storage).</p>}

    <nav className="gw-tabs" aria-label="Job goal sections">
      {TABS.map((t) => <button key={t.id} type="button" aria-current={tab === t.id ? "page" : undefined} className={tab === t.id ? "is-on" : ""} onClick={() => setTab(t.id)}>{t.label}</button>)}
    </nav>

    {tab === "overview" && (
      <section className="tools-panel" aria-labelledby="gw-over-title">
        <h2 id="gw-over-title" className="sr-only">Overview</h2>
        <div className="gw-ready">
          <div className={`gw-ring is-${scoreBand(readiness.score).tone}`} role="img" aria-label={`Preparation estimate ${readiness.score} out of 100: ${readiness.band}`}>
            <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" className="track" /><circle cx="50" cy="50" r="44" className="value" strokeDasharray={2 * Math.PI * 44} strokeDashoffset={2 * Math.PI * 44 * (1 - readiness.score / 100)} /></svg>
            <span><b>{readiness.score}</b><small>/100</small></span>
          </div>
          <div>
            <h3>{readiness.band}</h3>
            <p className="tools-muted">A coaching estimate of how much you've prepared for <b>this</b> job: job post, resume, skills, practice and checklist. It can't predict whether you'll be hired.</p>
          </div>
        </div>
        <ul className="gw-parts">{readiness.parts.map((p) => <li key={p.id}><span>{p.label}<small>{p.note}</small></span><i aria-hidden="true"><em style={{ width: `${(p.got / p.max) * 100}%` }} /></i><b>{p.got}/{p.max}</b></li>)}</ul>
        <div className="tools-today">
          <span className="eyebrow">Next steps for this job</span>
          <ol className="gw-steps">{steps.map((s) => <li key={s.text}><p>{s.text}</p><button className="btn btn-primary btn-sm" onClick={() => act(s)}>{s.kind === "practice" ? "Practise" : s.kind === "lesson" ? "Open lesson" : s.kind === "tracker" ? "Add to tracker" : "Go"} <Icon name="arrow" size={14} /></button></li>)}</ol>
        </div>
        <div className="tools-row">
          <button className="btn btn-primary" onClick={onPractise}><Icon name="mic" size={15} /> Mock interview for this job</button>
          <button className="btn btn-ghost" onClick={onInterviewSetup}><Icon name="file" size={15} /> Use in interview setup</button>
          <button className="btn btn-ghost" onClick={addToTracker}><Icon name="file" size={15} /> {goal.applicationId ? "Open in Application Tracker" : "Add to Application Tracker"}</button>
        </div>
        <p className="tools-muted">"Use in interview setup" opens the resume-based prep and live helper with this job's description{goal.resume ? " and resume" : ""} filled in.</p>
      </section>
    )}

    {tab === "job" && <JobAndResume goal={goal} onUpdate={onUpdate} onTools={onTools} />}

    {tab === "prepare" && <Prepare goal={goal} onUpdate={onUpdate} onOpenTrack={onOpenTrack} onPractise={onPractise} />}

    {tab === "practice" && (
      <section className="tools-panel" aria-labelledby="gw-prac-title">
        <h2 id="gw-prac-title">Practice and reports for this job</h2>
        <div className="tools-tiles">
          <div className="tools-tile"><b>{practice.answers}</b><small>Answers practised</small></div>
          <div className="tools-tile"><b>{practice.average ?? "–"}</b><small>Recent average /100</small></div>
          <div className="tools-tile"><b>{practice.reports}</b><small>Interview reports</small></div>
          <div className="tools-tile"><b>{readiness.score}</b><small>Preparation estimate</small></div>
        </div>
        <button className="btn btn-primary gw-self-start" onClick={onPractise}><Icon name="mic" size={15} /> Start a mock interview for this job</button>
        <h3>Interview reports</h3>
        {!debriefs.length && <p className="tools-muted">No reports yet. Finish a mock interview for this job and its report appears here.</p>}
        <div className="tools-list">{debriefs.map((d) => (
          <article key={d.id} className="tools-item">
            <div><b>{dateOf(d.at)} · {d.overall}/100 ({scoreBand(d.overall).label})</b><small>{d.answered} answered · communication {d.communication}/10 · {d.weakest ? `redo first: "${d.weakest.question}"` : "one answer"}</small><small>{d.nextSession.text}</small></div>
            <button className="btn btn-text btn-sm" aria-label={`Delete the report from ${dateOf(d.at)}`} onClick={() => { if (window.confirm("Delete this report?")) onDeleteReport(d.id); }}><Icon name="trash" size={14} /></button>
          </article>
        ))}</div>
        <h3>Answers</h3>
        {!history.length && <p className="tools-muted">No answers yet for this job.</p>}
        <div className="tools-list">{history.slice(0, 30).map((h) => (
          <article key={h.id} className="tools-item">
            <div><b>{h.question}</b><small>{dateOf(h.at)} · {QUESTION_TYPE_LABELS[h.type]} · {h.overall}/100 · {h.source === "ai" ? "AI coach" : "quick check"}</small>{h.topTip && <small>Focus: {h.topTip}</small>}</div>
            <button className="btn btn-text btn-sm" aria-label={`Delete this answer: ${h.question}`} onClick={() => { if (window.confirm("Delete this answer?")) onDeleteEntry(h.id); }}><Icon name="trash" size={14} /></button>
          </article>
        ))}</div>
        <p className="tools-muted">Answers you practise here are kept with this job only. Scores are coaching estimates, not a hiring prediction.</p>
      </section>
    )}

    {tab === "docs" && <Documents goal={goal} onUpdate={onUpdate} />}

    <div className="gw-danger">
      <button className="btn btn-text" onClick={onDelete}><Icon name="trash" size={15} /> Delete this job goal</button>
    </div>
  </>;
}

function JobAndResume({ goal, onUpdate, onTools }: { goal: JobGoal; onUpdate: (patch: Partial<JobGoal>) => void; onTools: (tool: "safety") => void }) {
  const [title, setTitle] = useState(goal.title);
  const [company, setCompany] = useState(goal.company);
  const [jobUrl, setJobUrl] = useState(goal.jobUrl);
  const [jobText, setJobText] = useState(goal.jobText);
  const [saved, setSaved] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [fileName, setFileName] = useState<string | undefined>();
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const flags = useMemo(() => checkJobPost(jobText), [jobText]);

  function saveJob(event: FormEvent) {
    event.preventDefault();
    onUpdate({ title: title.trim().slice(0, GOAL_LIMITS.title) || goal.title, company: company.trim().slice(0, GOAL_LIMITS.company), jobUrl: jobUrl.trim().slice(0, GOAL_LIMITS.url), jobText: jobText.slice(0, LIMITS.jobChars) });
    setSaved(true);
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const { extractResume } = await import("../lib/extract");
      const result = await extractResume(file);
      setResumeText(result.text);
      setFileName(result.fileName);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That file couldn't be read. Paste the text instead.");
    } finally {
      setBusy(false);
    }
  }

  function saveResume() {
    const resume = maskedResume(resumeText, fileName);
    if (!resume || !consent) return;
    onUpdate({ resume });
    setResumeText("");
    setFileName(undefined);
    setConsent(false);
  }

  return <>
    <form className="tools-panel tools-form tools-form-grid" onSubmit={saveJob} aria-labelledby="gw-job-title">
      <h2 id="gw-job-title" className="tools-span">The job</h2>
      <label>Job title<input value={title} onChange={(e) => { setTitle(e.target.value); setSaved(false); }} required maxLength={GOAL_LIMITS.title} /></label>
      <label>Company or client<input value={company} onChange={(e) => { setCompany(e.target.value); setSaved(false); }} maxLength={GOAL_LIMITS.company} /></label>
      <label className="tools-span">Link to the job post<input type="url" value={jobUrl} onChange={(e) => { setJobUrl(e.target.value); setSaved(false); }} maxLength={GOAL_LIMITS.url} placeholder="https://" /></label>
      <label className="tools-span">Job description<textarea rows={10} value={jobText} onChange={(e) => { setJobText(e.target.value); setSaved(false); }} maxLength={LIMITS.jobChars} placeholder="Paste the full job post." /></label>
      <div className="tools-row tools-span"><button className="btn btn-primary" type="submit">Save the job</button>{saved && <span className="tools-muted" role="status">Saved on this device.</span>}<small className="tools-muted">{jobText.length.toLocaleString()}/{LIMITS.jobChars.toLocaleString()} characters</small></div>
      {jobText.trim() && (flags.length ? (
        <div className="tools-span tools-result" role="status">
          <h3>{flags.length} scam warning sign{flags.length > 1 ? "s" : ""} in this post</h3>
          <ul className="tools-flags">{flags.map((f) => <li key={f.id} className={`is-${f.severity}`}><b>{f.title}</b><p>{f.why}</p></li>)}</ul>
          <button type="button" className="btn btn-text btn-sm gw-self-start" onClick={() => onTools("safety")}>Open the Job Safety Center</button>
        </div>
      ) : <p className="tools-muted tools-span">No common scam warning signs found in this post. That doesn't prove it's safe; check the business yourself.</p>)}
    </form>

    <section className="tools-panel" aria-labelledby="gw-res-title">
      <h2 id="gw-res-title">Your resume for this job</h2>
      {goal.resume ? (
        <div className="tools-item">
          <div><b>{goal.resume.fileName ?? "Pasted resume"}</b><small>Saved with this goal only · {goal.resume.text.length.toLocaleString()} characters · {goal.resume.masked} personal detail{goal.resume.masked === 1 ? "" : "s"} masked</small></div>
          <button className="btn btn-text btn-sm" onClick={() => { if (window.confirm("Remove the resume saved with this goal?")) onUpdate({ resume: null }); }}>Remove</button>
        </div>
      ) : <p className="tools-muted">No resume saved with this goal. Add one to get questions about your own experience and a skills check against this job.</p>}
      <div className="tools-form">
        <label>Upload a resume (PDF, DOCX or TXT, up to 8 MB)<input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={(e) => void readFile(e.target.files?.[0])} disabled={busy} /></label>
        {busy && <p className="tools-muted" role="status">Reading the file on your device…</p>}
        {error && <p className="tools-warn" role="alert">{error}</p>}
        <label>Or paste your resume text<textarea rows={6} value={resumeText} onChange={(e) => setResumeText(e.target.value)} maxLength={LIMITS.resumeChars} placeholder="Paste the text of your resume." /></label>
        <label className="tools-check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Save this resume in this browser with this job goal. Your name, email, phone number, IDs, address and links are masked first. It is not uploaded.</label>
        <div className="tools-row"><button className="btn btn-primary" type="button" onClick={saveResume} disabled={!resumeText.trim() || !consent}>{goal.resume ? "Replace the saved resume" : "Save resume with this goal"}</button></div>
        <p className="tools-muted">Only add true information. The coach never invents experience for you, and you shouldn't either.</p>
      </div>
    </section>
  </>;
}

function Prepare({ goal, onUpdate, onOpenTrack, onPractise }: { goal: JobGoal; onUpdate: (patch: Partial<JobGoal>) => void; onOpenTrack: (trackId: string) => void; onPractise: () => void }) {
  const skills = goalSkills(goal);
  const questions = goalQuestions(goal);
  return <>
    <section className="tools-panel" aria-labelledby="gw-skill-title">
      <h2 id="gw-skill-title">Skills this job asks for</h2>
      {!goal.jobText.trim() ? <p className="tools-muted">Add the job description first.</p> : !skills.length ? <p className="tools-muted">No common VA skills were found in this job post. Paste the full post, including the requirements.</p> : (
        <ul className="tools-ranked">{skills.map((s) => (
          <li key={s.name} className={s.inResume ? "is-have" : "is-gap"}>
            <span className={`gw-mark ${s.inResume ? "is-have" : "is-gap"}`} aria-hidden="true">{s.inResume ? <Icon name="check" size={14} /> : "!"}</span>
            <span><b>{s.name}</b><small>{!goal.resume ? "Add your resume to check this." : s.inResume ? "Your resume mentions this. Prepare one true example." : "Your resume doesn't mention this. Learn it, or add a real example if you have one."}</small></span>
            <button className="btn btn-ghost btn-sm" onClick={() => onOpenTrack(s.track)}>{trackTitle(s.track)} <Icon name="arrow" size={14} /></button>
          </li>
        ))}</ul>
      )}
      <p className="tools-muted">Found by matching common skill names in the text, on your device. It can miss skills described in other words.</p>
    </section>

    <section className="tools-panel" aria-labelledby="gw-check-title">
      <h2 id="gw-check-title">Prep checklist</h2>
      <ul className="tools-checklist">{PREP_CHECKLIST.map((item) => (
        <li key={item.id}><label><input type="checkbox" checked={Boolean(goal.checklist[item.id])} onChange={(e) => onUpdate({ checklist: { ...goal.checklist, [item.id]: e.target.checked } })} />{item.label}</label></li>
      ))}</ul>
    </section>

    <section className="tools-panel" aria-labelledby="gw-q-title">
      <h2 id="gw-q-title">Questions to expect ({questions.length})</h2>
      <p className="tools-muted">Built from this job's description{goal.resume ? " and the resume saved with it" : ""}. A mock interview picks six of them, one at a time.</p>
      <ol className="gw-questions">{questions.map((q) => (
        <li key={q.id}>
          <b>{q.text}</b>
          <small>{q.from === "job" ? "From the job post" : q.from === "resume" ? "From your resume" : q.from === "gap" ? "About a skill gap" : "Asked in most interviews"} · {QUESTION_TYPE_LABELS[q.type]}</small>
          <details><summary>Why they ask and what to say</summary><p>{q.why}</p><p><b>Listen for:</b> {q.lookFor}</p></details>
        </li>
      ))}</ol>
      <button className="btn btn-primary gw-self-start" onClick={onPractise}><Icon name="mic" size={15} /> Practise these questions</button>
    </section>
  </>;
}

function Documents({ goal, onUpdate }: { goal: JobGoal; onUpdate: (patch: Partial<JobGoal>) => void }) {
  const [notes, setNotes] = useState(goal.notes);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  function saveDoc(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    const doc = { id: editing ?? newDocId(), name: name.trim().slice(0, GOAL_LIMITS.docName), text: text.slice(0, GOAL_LIMITS.docChars), at: new Date().toISOString() };
    onUpdate({ docs: editing ? goal.docs.map((d) => (d.id === editing ? doc : d)) : [doc, ...goal.docs].slice(0, GOAL_LIMITS.docs) });
    setName(""); setText(""); setEditing(null);
  }
  const bundle = [`# ${goal.title}${goal.company ? ` at ${goal.company}` : ""}`, "", "## Notes", goal.notes || "(none)", ...goal.docs.flatMap((d) => ["", `## ${d.name}`, d.text])].join("\n");

  return <>
    <section className="tools-panel tools-form" aria-labelledby="gw-notes-title">
      <h2 id="gw-notes-title">Notes for this job</h2>
      <label className="sr-only" htmlFor="gw-notes">Notes</label>
      <textarea id="gw-notes" rows={5} value={notes} maxLength={GOAL_LIMITS.notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== goal.notes && onUpdate({ notes })} placeholder="Interview date, who you'll talk to, what you learned about the company…" />
      <p className="tools-muted">Saved when you click outside the box.</p>
    </section>
    <form className="tools-panel tools-form" onSubmit={saveDoc} aria-labelledby="gw-doc-title">
      <h2 id="gw-doc-title">{editing ? "Edit document" : `Documents (${goal.docs.length}/${GOAL_LIMITS.docs})`}</h2>
      <p className="tools-muted">Keep the cover letter, answers you prepared, or the client's test task for this job here.</p>
      <label>Document name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={GOAL_LIMITS.docName} placeholder="e.g. Cover letter" /></label>
      <label>Text<textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} maxLength={GOAL_LIMITS.docChars} /></label>
      <div className="tools-row">
        <button className="btn btn-primary" type="submit" disabled={!name.trim() || (!editing && goal.docs.length >= GOAL_LIMITS.docs)}>{editing ? "Save changes" : "Add document"}</button>
        {editing && <button type="button" className="btn btn-text" onClick={() => { setEditing(null); setName(""); setText(""); }}>Cancel</button>}
      </div>
      <div className="tools-list">{goal.docs.map((d) => (
        <article key={d.id} className="tools-item">
          <div><b>{d.name}</b><small>{dateOf(d.at)} · {d.text.length.toLocaleString()} characters</small></div>
          <div className="tools-row">
            <CopyButton text={d.text} label="Copy" />
            <button type="button" className="btn btn-text btn-sm" onClick={() => { setEditing(d.id); setName(d.name); setText(d.text); }}>Edit</button>
            <button type="button" className="btn btn-text btn-sm" aria-label={`Delete ${d.name}`} onClick={() => { if (window.confirm(`Delete "${d.name}"?`)) onUpdate({ docs: goal.docs.filter((x) => x.id !== d.id) }); }}><Icon name="trash" size={14} /></button>
          </div>
        </article>
      ))}</div>
      {(goal.docs.length > 0 || goal.notes) && <button type="button" className="btn btn-ghost gw-self-start" onClick={() => downloadText(`${goal.title.replace(/[^\w-]+/g, "-").slice(0, 40) || "job-goal"}-notes.md`, bundle)}><Icon name="download" size={15} /> Download notes and documents</button>}
    </form>
  </>;
}
