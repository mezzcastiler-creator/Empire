import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TRACKS as FREE_TRACKS, TOOLKIT as FREE_TOOLKIT } from "../academy/catalog";
import { ACADEMY_COUNTS } from "../academy/counts";
import {
  DICTIONARY, FREE_TOOLS, MESSAGE_TEMPLATES, NICHE_QUESTIONS, ONBOARDING_STEPS, ROADMAP_30, SAFETY_HABITS, SKILLS, SPRINT_14,
} from "../careers/data";
import {
  APPLICATION_STATUSES, addDays, applicationsCsv, caseStudyMarkdown, checkJobPost, fillTemplate, followUpsDue, scoreNiches, skillGaps, todayIso,
  type Application, type CaseStudy,
} from "../careers/logic";
import { KEYS, downloadText, readStored, uid, useStored, type Bookmark } from "../careers/storage";
import type { AuthSession } from "../lib/auth";
import { useProContent } from "../lib/proContent";
import { TOOL_CATALOG, type ToolId } from "../careers/catalog";
import { FirstClientRoadmap } from "./FirstClientRoadmap";
import { TaskHelp } from "./TaskHelp";
import { WorkSimulator } from "./WorkSimulator";
import { CopyButton, Icon } from "./ui";

export type { ToolId };

const TOOLS = TOOL_CATALOG;

const trackTitle = (id: string) => FREE_TRACKS.find((track) => track.id === id)?.title ?? id;

export function CareerTools({ session, initialTool, onBack, onOpenTrack, onUpgrade, onMicTest, onDemo, onJourney }: {
  session: AuthSession | null;
  initialTool?: ToolId;
  onJourney?: () => void;
  onBack: () => void;
  onOpenTrack: (trackId: string) => void;
  onUpgrade: () => void;
  onMicTest: () => void;
  onDemo: () => void;
}) {
  const [tool, setTool] = useState<ToolId | null>(initialTool ?? null);
  const topRef = useRef<HTMLDivElement>(null);
  const pro = useProContent(session);
  useEffect(() => { topRef.current?.scrollIntoView({ block: "start" }); }, [tool]);
  const current = TOOLS.find((item) => item.id === tool);

  return <main className="tools-page light-surface" ref={topRef}>
    {!current ? <>
      <button className="btn btn-text tools-back" onClick={onBack}><Icon name="back" size={16} /> Back</button>
      <header className="tools-head">
        <p className="eyebrow">Career tools</p>
        <h1>{TOOL_CATALOG.length} free tools that take you from <em>first lesson</em> to <em>first client.</em></h1>
        <p className="lede">Everything here works now, for free, and saves only on this device. Nothing you type is sent to a server or an AI.</p>
      </header>
      {["Start", "Learn", "Practise", "Get hired", "Organise"].map((group) => <section key={group} className="tools-group" aria-labelledby={`tools-${group}`}>
        <h2 id={`tools-${group}`}>{group}</h2>
        <div className="tools-grid">{TOOLS.filter((item) => item.group === group).map((item) => <button key={item.id} className="tools-card" onClick={() => setTool(item.id)}>
          <span className="tools-card-icon"><Icon name={item.icon} size={20} /></span>
          <span><b>{item.name}</b><small>{item.line}</small></span>
          <Icon name="arrow" size={16} className="tools-card-go" />
        </button>)}</div>
      </section>)}
    </> : <>
      <button className="btn btn-text tools-back" onClick={() => setTool(null)}><Icon name="back" size={16} /> All tools</button>
      <header className="tools-tool-head"><span className="tools-card-icon"><Icon name={current.icon} size={22} /></span><div><p className="eyebrow">{current.group}</p><h1>{current.name}</h1></div></header>
      {tool === "niche" && <NicheFinder onOpenTrack={onOpenTrack} />}
      {tool === "skills" && <SkillsAssessment onOpenTrack={onOpenTrack} />}
      {tool === "directory" && <ToolDirectory />}
      {tool === "portfolio" && <PortfolioBuilder />}
      {tool === "tracker" && <ApplicationTracker />}
      {tool === "safety" && <JobSafety />}
      {tool === "messages" && <MessageStudio />}
      {tool === "onboarding" && <OnboardingSimulator />}
      {tool === "dictionary" && <Dictionary />}
      {tool === "planner" && <LearningPlanner onOpenTrack={onOpenTrack} />}
      {tool === "notes" && <BookmarksNotes onOpenTrack={onOpenTrack} />}
      {tool === "progress" && <ProgressDashboard onOpenTool={setTool} onJourney={onJourney} />}
      {tool === "downloads" && <DownloadCenter isPro={pro.membership === "pro"} toolkit={pro.toolkit} onUpgrade={onUpgrade} />}
      {tool === "mock" && <MockProjects projects={pro.studio.mockProjects} isPro={pro.membership === "pro"} onUpgrade={onUpgrade} />}
      {tool === "sprint" && <FirstClientSprint onMicTest={onMicTest} onOpenTool={setTool} />}
      {tool === "simulator" && <WorkSimulator onOpenTrack={onOpenTrack} onOpenTool={setTool} />}
      {tool === "taskhelp" && <TaskHelp onOpenTrack={onOpenTrack} onOpenTool={setTool} />}
      {tool === "roadmap" && <FirstClientRoadmap onOpenTool={setTool} onMicTest={onMicTest} onAcademy={() => onOpenTrack("start-here-zero-to-va")} onDemo={onDemo} />}
    </>}
  </main>;
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`tools-panel ${className}`}>{children}</section>;
}

/* 1 · Niche Finder */
function NicheFinder({ onOpenTrack }: { onOpenTrack: (id: string) => void }) {
  const [answers, setAnswers] = useStored<Record<number, number>>(KEYS.niche, {});
  const done = Object.keys(answers).length === NICHE_QUESTIONS.length;
  const results = useMemo(() => scoreNiches(answers).slice(0, 3), [answers]);
  return <Panel>
    <ol className="tools-quiz">{NICHE_QUESTIONS.map((question, qi) => <li key={question.q}>
      <fieldset><legend>{qi + 1}. {question.q}</legend>
        <div className="tools-options">{question.options.map((option, oi) => <label key={option.label} className={answers[qi] === oi ? "is-picked" : ""}>
          <input type="radio" name={`niche-${qi}`} checked={answers[qi] === oi} onChange={() => setAnswers((current) => ({ ...current, [qi]: oi }))} />{option.label}
        </label>)}</div>
      </fieldset>
    </li>)}</ol>
    {done ? <div className="tools-result" role="status">
      <h2>Your best starting points</h2>
      <p className="tools-muted">This is a starting suggestion, not a test result. Try one path's free lesson before you decide.</p>
      <ol className="tools-ranked">{results.map((result, index) => <li key={result.trackId}><span className="tools-rank">{index + 1}</span><b>{trackTitle(result.trackId)}</b><button className="btn btn-ghost btn-sm" onClick={() => onOpenTrack(result.trackId)}>Open free lesson <Icon name="arrow" size={14} /></button></li>)}</ol>
      <button className="btn btn-text" onClick={() => setAnswers({})}>Start over</button>
    </div> : <p className="tools-muted">{Object.keys(answers).length}/{NICHE_QUESTIONS.length} answered. Your top three paths appear when you finish.</p>}
  </Panel>;
}

/* 2 · Skills Assessment */
const RATINGS = ["New to it", "Tried it", "Can do it", "Confident"];
function SkillsAssessment({ onOpenTrack }: { onOpenTrack: (id: string) => void }) {
  const [ratings, setRatings] = useStored<Record<string, number>>(KEYS.skills, {});
  const rated = Object.keys(ratings).length;
  const gaps = skillGaps(ratings);
  return <Panel>
    <p className="tools-muted">Be honest. Nobody sees this but you, and it decides what you should learn first.</p>
    <div className="tools-skill-list">{SKILLS.map((skill) => <div key={skill.id} className="tools-skill" role="radiogroup" aria-label={skill.label}>
      <span>{skill.label}</span>
      <div>{RATINGS.map((label, index) => <button key={label} role="radio" aria-checked={ratings[skill.id] === index + 1} className={ratings[skill.id] === index + 1 ? "is-picked" : ""} onClick={() => setRatings((current) => ({ ...current, [skill.id]: index + 1 }))}>{label}</button>)}</div>
    </div>)}</div>
    {rated === SKILLS.length && <div className="tools-result" role="status">
      <h2>{gaps.length ? "Learn these next" : "Strong foundation"}</h2>
      {gaps.length ? <ul className="tools-ranked">{gaps.slice(0, 4).map((gap) => <li key={gap.id}><b>{gap.label}</b><small>{RATINGS[gap.rating - 1]}</small><button className="btn btn-ghost btn-sm" onClick={() => onOpenTrack(gap.track)}>{trackTitle(gap.track)} <Icon name="arrow" size={14} /></button></li>)}</ul> : <p>You rated every skill as "can do" or better. Prove it with a mock client project and add it to your portfolio.</p>}
    </div>}
    {rated > 0 && rated < SKILLS.length && <p className="tools-muted">{rated}/{SKILLS.length} rated.</p>}
  </Panel>;
}

/* 3 · Free Tools Directory */
function ToolDirectory() {
  const [query, setQuery] = useState("");
  const categories = [...new Set(FREE_TOOLS.map((item) => item.category))];
  const shown = FREE_TOOLS.filter((item) => `${item.name} ${item.use} ${item.category}`.toLowerCase().includes(query.toLowerCase()));
  return <Panel>
    <label className="tools-search"><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tools…" aria-label="Search tools" /></label>
    <p className="tools-muted">Every tool listed has a free plan at the time of writing. Free plans change, so check the official site before relying on a feature. Links open the official home page.</p>
    {categories.map((category) => {
      const items = shown.filter((item) => item.category === category);
      if (!items.length) return null;
      return <div key={category} className="tools-dir-group"><h3>{category}</h3><ul>{items.map((item) => <li key={item.name}><a href={item.url} target="_blank" rel="noopener noreferrer"><b>{item.name}</b><small>{item.use}</small><span className="tools-ext">{new URL(item.url).hostname}</span></a></li>)}</ul></div>;
    })}
    {!shown.length && <p className="tools-muted">No tools match that search.</p>}
  </Panel>;
}

/* 4 · Portfolio Builder */
const EMPTY_CASE: Omit<CaseStudy, "id"> = { title: "", practice: true, niche: "", brief: "", process: "", tools: "", deliverable: "", link: "" };
function PortfolioBuilder() {
  const [items, setItems] = useStored<CaseStudy[]>(KEYS.portfolio, []);
  const [draft, setDraft] = useState<Omit<CaseStudy, "id">>(EMPTY_CASE);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  function save(event: FormEvent) {
    event.preventDefault();
    if (editing) setItems((list) => list.map((item) => item.id === editing ? { ...draft, id: editing } : item));
    else setItems((list) => [...list, { ...draft, id: uid() }]);
    setDraft(EMPTY_CASE);
    setEditing(null);
  }
  const markdown = caseStudyMarkdown(items, name);
  return <Panel>
    <form className="tools-form" onSubmit={save}>
      <h2>{editing ? "Edit case study" : "Add a case study"}</h2>
      <label>Project title<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required maxLength={120} placeholder="e.g. Order tracker for a bakery" /></label>
      <label className="tools-check"><input type="checkbox" checked={draft.practice} onChange={(event) => setDraft({ ...draft, practice: event.target.checked })} />This is a practice project with a fictional business</label>
      {!draft.practice && <p className="tools-warn">Only list client work you really did and have permission to share. Never invent clients or results.</p>}
      <label>Service<input value={draft.niche} onChange={(event) => setDraft({ ...draft, niche: event.target.value })} placeholder="e.g. Executive assistance" /></label>
      <label>The brief (the problem)<textarea rows={2} value={draft.brief} onChange={(event) => setDraft({ ...draft, brief: event.target.value })} /></label>
      <label>What you did, step by step<textarea rows={3} value={draft.process} onChange={(event) => setDraft({ ...draft, process: event.target.value })} /></label>
      <label>Tools used<input value={draft.tools} onChange={(event) => setDraft({ ...draft, tools: event.target.value })} /></label>
      <label>What you delivered<textarea rows={2} value={draft.deliverable} onChange={(event) => setDraft({ ...draft, deliverable: event.target.value })} placeholder="Describe the files or results. Don't add numbers you can't prove." /></label>
      <label>Link to a sample (optional)<input type="url" value={draft.link} onChange={(event) => setDraft({ ...draft, link: event.target.value })} placeholder="https://" /></label>
      <div className="tools-row"><button className="btn btn-primary" type="submit">{editing ? "Save changes" : "Add to portfolio"}</button>{editing && <button type="button" className="btn btn-text" onClick={() => { setEditing(null); setDraft(EMPTY_CASE); }}>Cancel</button>}</div>
    </form>
    <div className="tools-list">
      <h2>Your portfolio ({items.length})</h2>
      {!items.length && <p className="tools-muted">No case studies yet. Two or three labelled practice projects are a strong start.</p>}
      {items.map((item) => <article key={item.id} className="tools-item"><div><b>{item.title}</b><small>{item.practice ? "Practice project · fictional business" : "Client project"}{item.niche ? ` · ${item.niche}` : ""}</small></div><div className="tools-row"><button className="btn btn-text btn-sm" onClick={() => { setEditing(item.id); setDraft({ ...item }); }}>Edit</button><button className="btn btn-text btn-sm" onClick={() => setItems((list) => list.filter((entry) => entry.id !== item.id))} aria-label={`Delete ${item.title}`}><Icon name="trash" size={14} /></button></div></article>)}
      {items.length > 0 && <div className="tools-export"><label>Your name for the export<input value={name} onChange={(event) => setName(event.target.value)} /></label><div className="tools-row"><button className="btn btn-ghost" onClick={() => downloadText("portfolio.md", markdown)}><Icon name="download" size={15} /> Download (.md)</button><CopyButton text={markdown} label="Copy text" /></div></div>}
    </div>
  </Panel>;
}

/* 5 · Application Tracker */
const EMPTY_APP: Omit<Application, "id"> = { role: "", where: "", link: "", applied: todayIso(), status: "Applied", followUp: addDays(todayIso(), 5), notes: "" };
function ApplicationTracker() {
  const [apps, setApps] = useStored<Application[]>(KEYS.applications, []);
  const [draft, setDraft] = useState<Omit<Application, "id">>(EMPTY_APP);
  const [filter, setFilter] = useState("All");
  const today = todayIso();
  const due = followUpsDue(apps, today);
  const shown = filter === "All" ? apps : apps.filter((app) => app.status === filter);
  function add(event: FormEvent) {
    event.preventDefault();
    setApps((list) => [{ ...draft, id: uid() }, ...list]);
    setDraft({ ...EMPTY_APP, applied: todayIso(), followUp: addDays(todayIso(), 5) });
  }
  return <Panel>
    <div className="tools-stats">{APPLICATION_STATUSES.map((status) => <button key={status} className={filter === status ? "is-picked" : ""} onClick={() => setFilter(filter === status ? "All" : status)}><b>{apps.filter((app) => app.status === status).length}</b><small>{status}</small></button>)}</div>
    {due.length > 0 && <p className="tools-warn" role="status">{due.length} follow-up{due.length > 1 ? "s" : ""} due today or earlier. Use the Communication Studio's follow-up message.</p>}
    <form className="tools-form tools-form-grid" onSubmit={add}>
      <label>Role<input value={draft.role} onChange={(event) => setDraft({ ...draft, role: event.target.value })} required placeholder="e.g. Part-time admin VA" /></label>
      <label>Where you found it<input value={draft.where} onChange={(event) => setDraft({ ...draft, where: event.target.value })} placeholder="Platform or company" /></label>
      <label>Link<input type="url" value={draft.link} onChange={(event) => setDraft({ ...draft, link: event.target.value })} placeholder="https://" /></label>
      <label>Status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>{APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
      <label>Applied on<input type="date" value={draft.applied} onChange={(event) => setDraft({ ...draft, applied: event.target.value })} /></label>
      <label>Follow up on<input type="date" value={draft.followUp} onChange={(event) => setDraft({ ...draft, followUp: event.target.value })} /></label>
      <label className="tools-span">Notes<input value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} /></label>
      <button className="btn btn-primary tools-span" type="submit"><Icon name="plus" size={15} /> Add application</button>
    </form>
    <div className="tools-table" role="table" aria-label="Your applications">
      {shown.map((app) => <div className={`tools-table-row${due.some((item) => item.id === app.id) ? " is-due" : ""}`} role="row" key={app.id}>
        <span role="cell"><b>{app.link ? <a href={app.link} target="_blank" rel="noopener noreferrer">{app.role}</a> : app.role}</b><small>{app.where} · applied {app.applied}{app.followUp ? ` · follow up ${app.followUp}` : ""}</small>{app.notes && <small>{app.notes}</small>}</span>
        <span role="cell"><select aria-label={`Status for ${app.role}`} value={app.status} onChange={(event) => setApps((list) => list.map((item) => item.id === app.id ? { ...item, status: event.target.value } : item))}>{APPLICATION_STATUSES.map((status) => <option key={status}>{status}</option>)}</select></span>
        <span role="cell"><button className="btn btn-text btn-sm" aria-label={`Delete ${app.role}`} onClick={() => setApps((list) => list.filter((item) => item.id !== app.id))}><Icon name="trash" size={14} /></button></span>
      </div>)}
      {!shown.length && <p className="tools-muted">{apps.length ? "Nothing with this status." : "No applications yet. Add the first one above."}</p>}
    </div>
    {apps.length > 0 && <button className="btn btn-ghost" onClick={() => downloadText("applications.csv", applicationsCsv(apps))}><Icon name="download" size={15} /> Export CSV</button>}
  </Panel>;
}

/* 6 · Job Safety Center */
function JobSafety() {
  const [post, setPost] = useState("");
  const flags = checkJobPost(post);
  return <Panel>
    <label className="tools-form">Paste a job post or message<textarea rows={7} value={post} onChange={(event) => setPost(event.target.value)} placeholder="Paste the full post here. It's checked on your device and not sent anywhere." /></label>
    {post.trim() && <div className="tools-result" role="status">
      {flags.length ? <><h2>{flags.length} warning sign{flags.length > 1 ? "s" : ""} found</h2><ul className="tools-flags">{flags.map((flag) => <li key={flag.id} className={`is-${flag.severity}`}><b>{flag.title}</b><p>{flag.why}</p></li>)}</ul></>
        : <><h2>No common warning signs found</h2><p>That doesn't prove the post is safe. Still check the business yourself using the habits below.</p></>}
    </div>}
    <h2>Habits that keep you safe</h2>
    <ul className="tools-checklist">{SAFETY_HABITS.map((habit) => <li key={habit}><Icon name="shield" size={15} />{habit}</li>)}</ul>
    <p className="tools-muted">This checker looks for known patterns. It can miss new scams and can flag honest posts, so use your judgement too.</p>
  </Panel>;
}

/* 7 · Client Communication Studio */
function MessageStudio() {
  const [templateId, setTemplateId] = useState(MESSAGE_TEMPLATES[0].id);
  const [tone, setTone] = useState<"friendly" | "formal">("friendly");
  const [values, setValues] = useState<Record<string, string>>({});
  const template = MESSAGE_TEMPLATES.find((item) => item.id === templateId) ?? MESSAGE_TEMPLATES[0];
  const message = fillTemplate(tone === "friendly" ? template.friendly : template.formal, values);
  return <Panel className="tools-split">
    <div className="tools-form">
      <label>Situation<select value={templateId} onChange={(event) => setTemplateId(event.target.value)}>{MESSAGE_TEMPLATES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <div className="tools-seg" role="radiogroup" aria-label="Tone">{(["friendly", "formal"] as const).map((item) => <button key={item} role="radio" aria-checked={tone === item} className={tone === item ? "is-picked" : ""} onClick={() => setTone(item)}>{item === "friendly" ? "Friendly" : "Formal"}</button>)}</div>
      {template.fields.map((field) => <label key={field}>{field}<input value={values[field] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))} /></label>)}
    </div>
    <div className="tools-output"><span className="eyebrow">Your message</span><pre>{message}</pre><CopyButton text={message} label="Copy message" /><p className="tools-muted">Read it once more before sending, and change anything that doesn't sound like you.</p></div>
  </Panel>;
}

/* 8 · Onboarding Simulator */
function OnboardingSimulator() {
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useStored<number>(KEYS.onboarding, 0);
  const finished = step >= ONBOARDING_STEPS.length;
  const current = ONBOARDING_STEPS[Math.min(step, ONBOARDING_STEPS.length - 1)];
  function pick(index: number) {
    if (choice !== null) return;
    setChoice(index);
    if (index === current.best) setScore((value) => value + 1);
  }
  function next() {
    const nextStep = step + 1;
    if (nextStep >= ONBOARDING_STEPS.length) setBest((value) => Math.max(value, score));
    setStep(nextStep);
    setChoice(null);
  }
  return <Panel>
    <p className="tools-fictional">FICTIONAL CLIENT · Mabuhay Wellness is a made-up yoga studio used for practice.</p>
    {finished ? <div className="tools-result" role="status"><h2>{score}/{ONBOARDING_STEPS.length} strong choices</h2><p>{score === ONBOARDING_STEPS.length ? "You onboard like a professional." : "Review the feedback and try again. These habits are what clients remember."}</p><p className="tools-muted">Best so far: {Math.max(best, score)}/{ONBOARDING_STEPS.length}</p><button className="btn btn-primary" onClick={() => { setStep(0); setScore(0); setChoice(null); }}>Try again</button></div> : <>
      <p className="tools-muted">Step {step + 1} of {ONBOARDING_STEPS.length}</p>
      <h2 className="tools-situation">{current.situation}</h2>
      <div className="tools-options tools-options-stack">{current.options.map((option, index) => <button key={option} className={choice === null ? "" : index === current.best ? "is-good" : choice === index ? "is-bad" : "is-dim"} onClick={() => pick(index)} disabled={choice !== null && choice !== index && index !== current.best}>{option}</button>)}</div>
      {choice !== null && <div className={`tools-feedback ${choice === current.best ? "is-good" : "is-bad"}`} role="status"><b>{choice === current.best ? "Strong choice." : "There's a better move."}</b><p>{current.feedback}</p><button className="btn btn-primary btn-sm" onClick={next}>{step + 1 === ONBOARDING_STEPS.length ? "See result" : "Next"} <Icon name="arrow" size={14} /></button></div>}
    </>}
  </Panel>;
}

/* 9 · VA Dictionary */
function Dictionary() {
  const [query, setQuery] = useState("");
  const shown = DICTIONARY.filter((entry) => `${entry.term} ${entry.meaning}`.toLowerCase().includes(query.toLowerCase()));
  return <Panel>
    <label className="tools-search"><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a word, like scope or SOP" aria-label="Search the dictionary" /></label>
    <dl className="tools-dict">{shown.map((entry) => <div key={entry.term}><dt>{entry.term}</dt><dd>{entry.meaning}</dd></div>)}</dl>
    {!shown.length && <p className="tools-muted">No match. Try a shorter word.</p>}
  </Panel>;
}

/* 10 · Learning Planner (the free 30-day roadmap) */
function LearningPlanner({ onOpenTrack }: { onOpenTrack: (id: string) => void }) {
  const [plan, setPlan] = useStored<{ start: string; done: Record<number, boolean> }>(KEYS.planner, { start: "", done: {} });
  const completed = Object.values(plan.done).filter(Boolean).length;
  const today = todayIso();
  const todayIndex = plan.start ? Math.floor((Date.parse(today) - Date.parse(plan.start)) / 86_400_000) + 1 : 0;
  const nextDay = ROADMAP_30.find((day) => !plan.done[day.day]);
  return <Panel>
    <div className="tools-row tools-planner-head">
      <label>Start date<input type="date" value={plan.start} onChange={(event) => setPlan((current) => ({ ...current, start: event.target.value }))} /></label>
      <div className="tools-meter" aria-label={`${completed} of 30 days done`}><span style={{ width: `${(completed / 30) * 100}%` }} /></div>
      <b>{completed}/30</b>
    </div>
    {nextDay && <div className="tools-today"><span className="eyebrow">{plan.start && todayIndex >= 1 && todayIndex <= 30 ? `Today is day ${todayIndex}` : "Next up"}</span><p><b>Day {nextDay.day}:</b> {nextDay.task}</p></div>}
    <ol className="tools-days">{ROADMAP_30.map((day) => <li key={day.day} className={plan.done[day.day] ? "is-done" : day.day === todayIndex ? "is-today" : ""}>
      <label><input type="checkbox" checked={Boolean(plan.done[day.day])} onChange={(event) => setPlan((current) => ({ ...current, done: { ...current.done, [day.day]: event.target.checked } }))} /><span><b>Day {day.day}{plan.start ? ` · ${new Date(`${addDays(plan.start, day.day - 1)}T00:00:00`).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}` : ""}</b>{day.task}</span></label>
      {day.track && <button className="btn btn-text btn-sm" onClick={() => onOpenTrack(day.track!)}>Open lesson</button>}
    </li>)}</ol>
    <button className="btn btn-ghost" onClick={() => downloadText("30-day-va-roadmap.txt", ROADMAP_30.map((day) => `[${plan.done[day.day] ? "x" : " "}] Day ${day.day}: ${day.task}`).join("\n"))}><Icon name="download" size={15} /> Download plan</button>
  </Panel>;
}

/* 11 · Bookmarks & Notes */
interface Note { id: string; title: string; body: string; updated: number }
function BookmarksNotes({ onOpenTrack }: { onOpenTrack: (id: string) => void }) {
  const [bookmarks, setBookmarks] = useStored<Bookmark[]>(KEYS.bookmarks, []);
  const [notes, setNotes] = useStored<Note[]>(KEYS.notes, []);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  function add(event: FormEvent) {
    event.preventDefault();
    setNotes((list) => [{ id: uid(), title: title.trim() || "Untitled note", body, updated: Date.now() }, ...list]);
    setTitle("");
    setBody("");
  }
  return <Panel className="tools-split">
    <div>
      <h2>Bookmarked lessons</h2>
      {!bookmarks.length && <p className="tools-muted">Tap "Save lesson" on any Academy lesson and it appears here.</p>}
      <ul className="tools-bookmarks">{bookmarks.map((item) => <li key={item.id}><button className="btn btn-text" onClick={() => item.trackId && onOpenTrack(item.trackId)}><Icon name="bookmark" size={14} />{item.title}</button><button className="btn btn-text btn-sm" aria-label={`Remove ${item.title}`} onClick={() => setBookmarks((list) => list.filter((entry) => entry.id !== item.id))}><Icon name="x" size={14} /></button></li>)}</ul>
    </div>
    <div>
      <form className="tools-form" onSubmit={add}><h2>New note</h2><label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} /></label><label>Note<textarea rows={4} value={body} onChange={(event) => setBody(event.target.value)} required maxLength={5000} /></label><button className="btn btn-primary" type="submit">Save note</button></form>
      <ul className="tools-notes">{notes.map((note) => <li key={note.id}><div><b>{note.title}</b><small>{new Date(note.updated).toLocaleDateString("en-PH")}</small></div><p>{note.body}</p><button className="btn btn-text btn-sm" onClick={() => setNotes((list) => list.filter((entry) => entry.id !== note.id))}>Delete</button></li>)}</ul>
    </div>
  </Panel>;
}

/* 12 · Progress Dashboard */
function ProgressDashboard({ onOpenTool, onJourney }: { onOpenTool: (id: ToolId) => void; onJourney?: () => void }) {
  const lessons = Object.values(readStored<Record<string, boolean>>(KEYS.academyProgress, {})).filter(Boolean).length;
  const plan = readStored<{ done: Record<number, boolean> }>(KEYS.planner, { done: {} });
  const sprint = readStored<Record<string, boolean>>(KEYS.sprint, {});
  const apps = readStored<Application[]>(KEYS.applications, []);
  const portfolio = readStored<CaseStudy[]>(KEYS.portfolio, []);
  const mock = readStored<Record<string, Record<number, boolean>>>(KEYS.mock, {});
  const skills = Object.keys(readStored<Record<string, number>>(KEYS.skills, {})).length;
  const niche = Object.keys(readStored<Record<number, number>>(KEYS.niche, {})).length;
  const tiles: { label: string; value: string; tool: ToolId }[] = [
    { label: "Lessons completed", value: String(lessons), tool: "planner" },
    { label: "Roadmap days done", value: `${Object.values(plan.done ?? {}).filter(Boolean).length}/30`, tool: "planner" },
    { label: "Sprint tasks done", value: `${Object.values(sprint).filter(Boolean).length}/${SPRINT_14.reduce((sum, day) => sum + day.tasks.length, 0)}`, tool: "sprint" },
    { label: "Applications sent", value: String(apps.filter((app) => app.status !== "Saved").length), tool: "tracker" },
    { label: "Interviews", value: String(apps.filter((app) => app.status === "Interview" || app.status === "Offer").length), tool: "tracker" },
    { label: "Portfolio case studies", value: String(portfolio.length), tool: "portfolio" },
    { label: "Mock projects started", value: String(Object.keys(mock).length), tool: "mock" },
    { label: "Skills rated", value: `${skills}/${SKILLS.length}`, tool: "skills" },
  ];
  const nextStep = niche < NICHE_QUESTIONS.length ? { text: "Find your niche first.", tool: "niche" as ToolId }
    : portfolio.length < 2 ? { text: "Build two labelled practice projects.", tool: "mock" as ToolId }
    : apps.length < 10 ? { text: "Save and send your first 10 applications.", tool: "tracker" as ToolId }
    : { text: "Keep your sprint going and follow up on applications.", tool: "sprint" as ToolId };
  return <Panel>
    <div className="tools-tiles">{tiles.map((tile) => <button key={tile.label} className="tools-tile" onClick={() => onOpenTool(tile.tool)}><b>{tile.value}</b><small>{tile.label}</small></button>)}</div>
    <div className="tools-today"><span className="eyebrow">Your next step</span><p>{nextStep.text}</p><button className="btn btn-primary btn-sm" onClick={() => onOpenTool(nextStep.tool)}>Go <Icon name="arrow" size={14} /></button></div>
    {onJourney && <div className="tools-today"><span className="eyebrow">See the whole picture</span><p>My journey puts these numbers together with your interview reports and job goals, gives a preparation estimate and a plan for this week, and lets you delete any saved item.</p><button className="btn btn-ghost btn-sm" onClick={onJourney}>Open my journey <Icon name="arrow" size={14} /></button></div>}
    <p className="tools-muted">These numbers come from this device only. Signed-in Pro members also sync lesson progress to the cloud.</p>
  </Panel>;
}

/* 13 · Download Center */
function DownloadCenter({ isPro, toolkit, onUpgrade }: { isPro: boolean; toolkit: { id: string; title: string; category: string; content: string }[]; onUpgrade: () => void }) {
  const lockedCount = Math.max(0, ACADEMY_COUNTS.templates - FREE_TOOLKIT.length);
  const checklists = [
    { name: "30-day VA roadmap", file: "30-day-va-roadmap.txt", text: ROADMAP_30.map((day) => `[ ] Day ${day.day}: ${day.task}`).join("\n") },
    { name: "14-day first client sprint", file: "first-client-sprint.txt", text: SPRINT_14.map((day) => `Day ${day.day}: ${day.title}\n${day.tasks.map((task) => `  [ ] ${task}`).join("\n")}`).join("\n\n") },
    { name: "Job safety habits", file: "job-safety-checklist.txt", text: SAFETY_HABITS.map((habit) => `[ ] ${habit}`).join("\n") },
    { name: "VA dictionary", file: "va-dictionary.txt", text: DICTIONARY.map((entry) => `${entry.term}\n  ${entry.meaning}`).join("\n\n") },
  ];
  return <Panel>
    <h2>Checklists</h2>
    <ul className="tools-downloads">{checklists.map((item) => <li key={item.file}><span><b>{item.name}</b><small>.txt · free</small></span><button className="btn btn-ghost btn-sm" onClick={() => downloadText(item.file, item.text)}><Icon name="download" size={14} /> Download</button></li>)}</ul>
    <h2>Templates {isPro ? `(${toolkit.length})` : "(free samples)"}</h2>
    <ul className="tools-downloads">{toolkit.map((item) => <li key={item.id}><span><b>{item.title}</b><small>{item.category} · .txt</small></span><button className="btn btn-ghost btn-sm" onClick={() => downloadText(`${item.id}.txt`, `${item.title}\n\n${item.content}`)}><Icon name="download" size={14} /> Download</button></li>)}</ul>
    {!isPro && <div className="tools-teaser"><Icon name="lock" size={16} /><span><b>{lockedCount} more templates are in Pro.</b> They are sent by the server only after your membership is confirmed.</span><button className="btn btn-primary btn-sm" onClick={onUpgrade}>See Pro</button></div>}
  </Panel>;
}

/* 14 · Mock Client Projects */
function MockProjects({ projects, isPro, onUpgrade }: { projects: import("../academy/studio-types").MockProject[]; isPro: boolean; onUpgrade: () => void }) {
  const [progress, setProgress] = useStored<Record<string, Record<number, boolean>>>(KEYS.mock, {});
  const [open, setOpen] = useState<string | null>(projects[0]?.id ?? null);
  return <Panel>
    <p className="tools-fictional">FICTIONAL CLIENTS · Every business below is made up for practice. Label your work as practice in your portfolio.</p>
    <div className="tools-mock-list">{projects.map((project) => {
      const done = Object.values(progress[project.id] ?? {}).filter(Boolean).length;
      const isOpen = open === project.id;
      return <article key={project.id} className={`tools-mock${isOpen ? " is-open" : ""}`}>
        <button className="tools-mock-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : project.id)}><span><small>{project.niche} · {project.level} · {project.hours}</small><b>{project.title}</b></span><span className="tools-mock-count">{done}/{project.deliverables.length}</span></button>
        {isOpen && <div className="tools-mock-body">
          <p className="tools-muted">{project.client}</p>
          <p>{project.brief}</p>
          <h4>You'll need</h4><ul>{project.materials.map((item) => <li key={item}>{item}</li>)}</ul>
          <h4>Deliverables</h4><ul className="tools-checklist">{project.deliverables.map((item, index) => <li key={item}><label><input type="checkbox" checked={Boolean(progress[project.id]?.[index])} onChange={(event) => setProgress((current) => ({ ...current, [project.id]: { ...current[project.id], [index]: event.target.checked } }))} />{item}</label></li>)}</ul>
          <h4>How to check your work</h4><ul>{project.rubric.map((item) => <li key={item}>{item}</li>)}</ul>
          <p><b>Stretch goal:</b> {project.stretch}</p>
        </div>}
      </article>;
    })}</div>
    {!isPro && <div className="tools-teaser"><Icon name="lock" size={16} /><span><b>6 more mock client projects are in Pro</b>: real estate, e-commerce, executive calendar, support macros, lead research and podcast publishing.</span><button className="btn btn-primary btn-sm" onClick={onUpgrade}>See Pro</button></div>}
  </Panel>;
}

/* 15 · First Client Sprint */
function FirstClientSprint({ onMicTest, onOpenTool }: { onMicTest: () => void; onOpenTool: (id: ToolId) => void }) {
  const [done, setDone] = useStored<Record<string, boolean>>(KEYS.sprint, {});
  const total = SPRINT_14.reduce((sum, day) => sum + day.tasks.length, 0);
  const count = Object.values(done).filter(Boolean).length;
  return <Panel>
    <div className="tools-row tools-planner-head"><div className="tools-meter" aria-label={`${count} of ${total} tasks done`}><span style={{ width: `${(count / total) * 100}%` }} /></div><b>{count}/{total}</b></div>
    <p className="tools-muted">Do it after you have two practice projects. Use the Application Tracker for days 4–13, and the mic test before day 6.</p>
    <div className="tools-row"><button className="btn btn-ghost btn-sm" onClick={() => onOpenTool("tracker")}>Open tracker</button><button className="btn btn-ghost btn-sm" onClick={onMicTest}>Test my mic</button></div>
    <ol className="tools-sprint">{SPRINT_14.map((day) => {
      const dayDone = day.tasks.every((_, index) => done[`${day.day}-${index}`]);
      return <li key={day.day} className={dayDone ? "is-done" : ""}><span className="tools-rank">{day.day}</span><div><b>{day.title}</b>{day.tasks.map((task, index) => <label key={task}><input type="checkbox" checked={Boolean(done[`${day.day}-${index}`])} onChange={(event) => setDone((current) => ({ ...current, [`${day.day}-${index}`]: event.target.checked }))} />{task}</label>)}</div></li>;
    })}</ol>
  </Panel>;
}
