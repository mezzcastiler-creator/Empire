import { useMemo, useRef, useState, useEffect } from "react";
import { TRACKS } from "../academy/catalog";
import { FORMAT_LABEL } from "../coach/formats";
import { deleteAccountEntry } from "../coach/cloud";
import { deleteDebrief, loadDebriefs, type DebriefRecord } from "../coach/debrief";
import { deleteEntry, loadHistory, type HistoryEntry } from "../coach/history";
import type { ToolId } from "../careers/catalog";
import { journeyPlan, journeySnapshot, type JourneyGo, type JourneyInput } from "../careers/journey";
import { todayIso, type Application, type CaseStudy } from "../careers/logic";
import { SIM_KEY, SIM_TASKS, type SimSaved } from "../careers/simulator";
import { KEYS, readStored, writeStored } from "../careers/storage";
import { loadGoals, removeGoal, saveGoals, type JobGoal } from "../goals/goals";
import type { AuthSession } from "../lib/auth";
import { Icon } from "./ui";
import "../goals/goals.css";
import "./journey.css";

const trackTitle = (id: string) => TRACKS.find((track) => track.id === id)?.title ?? "VA Academy";
const dateOf = (iso: string) => {
  const time = Date.parse(iso);
  return Number.isFinite(time) ? new Date(time).toLocaleDateString("en-PH", { dateStyle: "medium" }) : "";
};

interface Data {
  niche: Record<number, number>;
  skills: Record<string, number>;
  lessons: number;
  plannerDays: number;
  sprintDone: number;
  portfolio: CaseStudy[];
  applications: Application[];
  mockStarted: number;
  simulator: Record<string, SimSaved>;
  history: HistoryEntry[];
  debriefs: DebriefRecord[];
  goals: JobGoal[];
}

function readAll(): Data {
  const plan = readStored<{ done?: Record<number, boolean> }>(KEYS.planner, { done: {} });
  return {
    niche: readStored<Record<number, number>>(KEYS.niche, {}),
    skills: readStored<Record<string, number>>(KEYS.skills, {}),
    lessons: Object.values(readStored<Record<string, boolean>>(KEYS.academyProgress, {})).filter(Boolean).length,
    plannerDays: Object.values(plan.done ?? {}).filter(Boolean).length,
    sprintDone: Object.values(readStored<Record<string, boolean>>(KEYS.sprint, {})).filter(Boolean).length,
    portfolio: readStored<CaseStudy[]>(KEYS.portfolio, []),
    applications: readStored<Application[]>(KEYS.applications, []),
    mockStarted: Object.keys(readStored<Record<string, unknown>>(KEYS.mock, {})).length,
    simulator: readStored<Record<string, SimSaved>>(SIM_KEY, {}),
    history: loadHistory(),
    debriefs: loadDebriefs(),
    goals: loadGoals(),
  };
}

type Kind = "report" | "answer" | "goal" | "simulator" | "portfolio" | "application" | "skills" | "niche";
type Filter = "all" | "interview" | "goals" | "work" | "applications";
const FILTERS: { id: Filter; label: string; kinds: Kind[] }[] = [
  { id: "all", label: "Everything", kinds: ["report", "answer", "goal", "simulator", "portfolio", "application", "skills", "niche"] },
  { id: "interview", label: "Interview practice", kinds: ["report", "answer"] },
  { id: "goals", label: "Job goals", kinds: ["goal"] },
  { id: "work", label: "Practice work", kinds: ["simulator", "portfolio", "skills", "niche"] },
  { id: "applications", label: "Applications", kinds: ["application"] },
];
const KIND_LABEL: Record<Kind, string> = {
  report: "Interview report", answer: "Practice answer", goal: "Job goal", simulator: "Work Simulator", portfolio: "Portfolio",
  application: "Application", skills: "Skills Assessment", niche: "Niche Finder",
};

interface Item {
  key: string;
  kind: Kind;
  title: string;
  detail: string;
  at: string;
  go: JourneyGo;
  openLabel: string;
  extra?: { label: string; run: () => void };
  remove: () => void | Promise<void>;
  confirm: string;
}

const PAGE = 20;

/** My journey: readiness (a coaching estimate), a short plan, where to continue, and every saved item with delete. */
export function CareerJourney({ session, onBack, onAcademy, onTools, onCoach, onGoals }: {
  session: AuthSession | null;
  onBack: () => void;
  onAcademy: (trackId?: string) => void;
  onTools: (tool?: ToolId) => void;
  onCoach: (tab: "practice" | "learn" | "progress") => void;
  onGoals: (goalId?: string) => void;
}) {
  const [data, setData] = useState<Data>(readAll);
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const [notice, setNotice] = useState("");
  const topRef = useRef<HTMLElement>(null);
  useEffect(() => { topRef.current?.scrollIntoView({ block: "start" }); }, []);

  const input: JourneyInput = useMemo(() => ({ ...data, today: todayIso() }), [data]);
  const snapshot = useMemo(() => journeySnapshot(input), [input]);
  const plan = useMemo(() => journeyPlan(input, trackTitle), [input]);
  const refresh = () => setData(readAll());

  const go = (target: JourneyGo) => {
    if (target.kind === "tool") onTools(target.tool);
    else if (target.kind === "track") onAcademy(target.track);
    else if (target.kind === "coach") onCoach(target.tab);
    else onGoals(target.goalId);
  };

  const items = useMemo<Item[]>(() => {
    const list: Item[] = [];
    for (const d of data.debriefs) list.push({
      key: `report-${d.id}`, kind: "report", at: d.at,
      title: d.goalTitle ? `${d.goalTitle} · ${FORMAT_LABEL[d.format as keyof typeof FORMAT_LABEL] ?? "Interview"}` : `${d.role} · ${FORMAT_LABEL[d.format as keyof typeof FORMAT_LABEL] ?? "Interview"}`,
      detail: `${d.overall}/100 coaching estimate · ${d.answered} answered`,
      go: { kind: "coach", tab: "progress" }, openLabel: "Open reports",
      confirm: "Delete this interview report? Your answers stay in your history.",
      remove: () => { deleteDebrief(d.id); },
    });
    for (const h of data.history) list.push({
      key: `answer-${h.id}`, kind: "answer", at: h.at,
      title: h.question,
      detail: `${h.overall}/100 · ${h.role}${h.synced ? " · score also saved in your account" : ""}`,
      go: { kind: "coach", tab: "progress" }, openLabel: "Open history",
      confirm: h.synced && session ? "Delete this answer from this device and its score from your account?" : "Delete this answer from this device?",
      remove: async () => {
        deleteEntry(h.id);
        if (session && h.synced && !(await deleteAccountEntry(session, h.id))) setNotice("Deleted on this device, but we couldn't reach your account to delete the saved score. Try again later from the interview coach.");
      },
    });
    for (const g of data.goals) list.push({
      key: `goal-${g.id}`, kind: "goal", at: g.updatedAt,
      title: `${g.title}${g.company ? ` · ${g.company}` : ""}`,
      detail: `${g.status}${g.resume ? " · resume saved (masked)" : ""}${g.docs.length ? ` · ${g.docs.length} document${g.docs.length === 1 ? "" : "s"}` : ""}`,
      go: { kind: "goals", goalId: g.id }, openLabel: "Open goal",
      extra: g.resume ? { label: "Remove saved resume", run: () => {
        if (!window.confirm(`Remove the resume saved with "${g.title}"? The goal stays.`)) return;
        saveGoals(loadGoals().map((goal) => (goal.id === g.id ? { ...goal, resume: null, updatedAt: new Date().toISOString() } : goal)));
        refresh();
      } } : undefined,
      confirm: `Delete "${g.title}"?\n\nThis removes its job description, saved resume, documents, checklist and interview reports from this device. Your general practice scores stay.`,
      remove: () => { removeGoal(g.id); },
    });
    for (const task of SIM_TASKS) {
      const saved = data.simulator[task.id];
      if (!saved) continue;
      list.push({
        key: `sim-${task.id}`, kind: "simulator", at: saved.at,
        title: task.title, detail: `${saved.score}% of the rubric met · ${task.niche}`,
        go: { kind: "tool", tool: "simulator" }, openLabel: "Open task",
        confirm: `Delete your answer to "${task.title}"?`,
        remove: () => { const next = { ...readStored<Record<string, SimSaved>>(SIM_KEY, {}) }; delete next[task.id]; writeStored(SIM_KEY, next); },
      });
    }
    for (const c of data.portfolio) list.push({
      key: `portfolio-${c.id}`, kind: "portfolio", at: "",
      title: c.title || "Untitled project", detail: c.practice ? "Practice project · fictional business" : "Client project",
      go: { kind: "tool", tool: "portfolio" }, openLabel: "Open portfolio",
      confirm: `Delete "${c.title || "this case study"}" from your portfolio?`,
      remove: () => { writeStored(KEYS.portfolio, readStored<CaseStudy[]>(KEYS.portfolio, []).filter((item) => item.id !== c.id)); },
    });
    for (const a of data.applications) list.push({
      key: `app-${a.id}`, kind: "application", at: a.applied ? `${a.applied}T00:00:00` : "",
      title: `${a.role}${a.where ? ` · ${a.where}` : ""}`, detail: `${a.status}${a.followUp ? ` · follow up ${a.followUp}` : ""}`,
      go: { kind: "tool", tool: "tracker" }, openLabel: "Open tracker",
      confirm: `Delete the application "${a.role}"?`,
      remove: () => { writeStored(KEYS.applications, readStored<Application[]>(KEYS.applications, []).filter((item) => item.id !== a.id)); },
    });
    if (Object.keys(data.skills).length) list.push({
      key: "skills", kind: "skills", at: "", title: "Your skill ratings", detail: `${Object.keys(data.skills).length} skills rated`,
      go: { kind: "tool", tool: "skills" }, openLabel: "Open", confirm: "Clear your skill ratings?",
      remove: () => { writeStored(KEYS.skills, {}); },
    });
    if (Object.keys(data.niche).length) list.push({
      key: "niche", kind: "niche", at: "", title: "Your Niche Finder answers", detail: `${Object.keys(data.niche).length} answered`,
      go: { kind: "tool", tool: "niche" }, openLabel: "Open", confirm: "Clear your Niche Finder answers?",
      remove: () => { writeStored(KEYS.niche, {}); },
    });
    return list.sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));
  }, [data, session]);

  const kinds = FILTERS.find((f) => f.id === filter)?.kinds ?? [];
  const visible = items.filter((item) => kinds.includes(item.kind));
  const recent = items.filter((item) => item.at && ["report", "answer", "goal", "simulator", "application"].includes(item.kind)).slice(0, 3);

  async function remove(item: Item) {
    if (!window.confirm(item.confirm)) return;
    setNotice("");
    await item.remove();
    refresh();
  }

  return <main className="tools-page light-surface jr" ref={topRef}>
    <button className="btn btn-text tools-back" onClick={onBack}><Icon name="back" size={16} /> Back</button>
    <header className="tools-head">
      <p className="eyebrow">My journey</p>
      <h1>Learn. Build. Practise. Apply. <em>All in one place.</em></h1>
      <p className="lede">What you've done across the VA Academy, the career tools, the interview coach and your job goals, with what to do next. It reads only what's saved in this browser.</p>
    </header>

    <section className="tools-panel jr-ready" aria-labelledby="jr-ready-title">
      <div className="jr-ready-head">
        <div className={`gw-ring jr-ring ${snapshot.overall >= 80 ? "is-great" : snapshot.overall >= 55 ? "is-good" : snapshot.overall >= 25 ? "is-mid" : "is-low"}`} role="img" aria-label={`Preparation estimate ${snapshot.overall} out of 100`}>
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="track" cx="60" cy="60" r="52" /><circle className="value" cx="60" cy="60" r="52" strokeDasharray={2 * Math.PI * 52} strokeDashoffset={2 * Math.PI * 52 * (1 - snapshot.overall / 100)} /></svg>
          <span><b>{snapshot.overall}</b><small>of 100</small></span>
        </div>
        <div>
          <h2 id="jr-ready-title">{snapshot.band}</h2>
          <p className="tools-muted">A coaching estimate of the preparation you've done here. It is not a test result and it doesn't predict whether you'll be hired. It goes up as you learn, build proof, practise and apply.</p>
        </div>
      </div>
      <div className="jr-pillars">{snapshot.pillars.map((pillar) => <details key={pillar.id} className="jr-pillar">
        <summary><span>{pillar.label}</span><i aria-hidden="true"><em style={{ width: `${pillar.score}%` }} /></i><b>{pillar.score}</b></summary>
        <ul>{pillar.parts.map((p) => <li key={p.label}><span>{p.label}<small>{p.note}</small></span><b>{p.got}/{p.max}</b></li>)}</ul>
      </details>)}</div>
    </section>

    <section className="tools-panel" aria-labelledby="jr-plan-title">
      <h2 id="jr-plan-title">Your plan for this week</h2>
      <p className="tools-muted">Picked from your niche, your skill ratings, your practice scores and your job goals.</p>
      <ol className="jr-plan">{plan.map((step, index) => <li key={step.id}>
        <span className="tools-rank">{index + 1}</span>
        <span><b>{step.text}</b><small>{step.why}</small></span>
        <button className="btn btn-ghost btn-sm" onClick={() => go(step.go)}>Start <Icon name="arrow" size={14} /></button>
      </li>)}</ol>
    </section>

    {recent.length > 0 && <section className="tools-panel" aria-labelledby="jr-continue-title">
      <h2 id="jr-continue-title">Continue where you left off</h2>
      <div className="jr-continue">{recent.map((item) => <button key={item.key} className="jr-card" onClick={() => go(item.go)}>
        <small>{KIND_LABEL[item.kind]} · {dateOf(item.at)}</small>
        <b>{item.title}</b>
        <span>{item.detail}</span>
        <em>Continue <Icon name="arrow" size={14} /></em>
      </button>)}</div>
    </section>}

    <section className="tools-panel" aria-labelledby="jr-history-title">
      <h2 id="jr-history-title">Your history</h2>
      <p className="tools-muted">Everything saved in this browser, newest first. Each job goal keeps its own job post, resume and reports apart from the others. Delete anything you don't want to keep.</p>
      <div className="tools-seg" role="tablist" aria-label="Show">
        {FILTERS.map((f) => <button key={f.id} role="tab" aria-selected={filter === f.id} className={filter === f.id ? "is-picked" : ""} onClick={() => { setFilter(f.id); setShown(PAGE); }}>{f.label}</button>)}
      </div>
      {notice && <p className="tools-warn" role="alert">{notice}</p>}
      {!visible.length ? <p className="tools-muted">Nothing here yet.</p> : <ul className="jr-history">{visible.slice(0, shown).map((item) => <li key={item.key}>
        <div>
          <small>{KIND_LABEL[item.kind]}{item.at ? ` · ${dateOf(item.at)}` : ""}</small>
          <b>{item.title}</b>
          <span>{item.detail}</span>
        </div>
        <div className="tools-row">
          <button className="btn btn-text btn-sm" onClick={() => go(item.go)}>{item.openLabel}</button>
          {item.extra && <button className="btn btn-text btn-sm" onClick={item.extra.run}>{item.extra.label}</button>}
          <button className="btn btn-text btn-sm jr-delete" onClick={() => void remove(item)} aria-label={`Delete ${KIND_LABEL[item.kind].toLowerCase()}: ${item.title}`}><Icon name="trash" size={14} /></button>
        </div>
      </li>)}</ul>}
      {visible.length > shown && <button className="btn btn-ghost btn-sm" onClick={() => setShown((n) => n + PAGE)}>Show more ({visible.length - shown} left)</button>}
      <p className="tools-muted">Interview answer text, job goals, resumes, reports and tool data stay in this browser. Signed-in members also keep interview score summaries in their account; deleting an answer here deletes that score too.</p>
    </section>
  </main>;
}
