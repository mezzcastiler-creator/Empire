import { useEffect, useMemo, useState } from "react";
import { TRACKS as FREE_TRACKS, TOOLKIT as FREE_TOOLKIT, TOOLKIT_OUTLINE, type AcademyLesson, type AcademyTrack, type ToolkitItem } from "../academy/catalog";
import { CopyButton, Icon } from "./ui";
import { AcademyStudio, type AcademyStudioTab } from "./AcademyStudio";
import type { AuthSession } from "../lib/auth";

type AcademyView = "catalog" | "track" | "lesson";
type AcademyTab = "paths" | "toolkit" | AcademyStudioTab;
type ProgressMap = Record<string, boolean>;
type PracticeEntry = { text: string; savedAt: number | null };
type PracticeMap = Record<string, PracticeEntry>;
type MembershipState = "checking" | "free" | "pro";
const PROGRESS_KEY = "interviewmate.academy.progress.v1";
const PRACTICE_KEY = "interviewmate.academy.practice.v2";
const PATH_FINDER_OPTIONS = [
  { id: "organize", title: "I like keeping things organised", detail: "Planning, calendars, systems, and follow-through", tracks: ["va-foundations", "executive-assistant", "project-coordination", "automation-va"] },
  { id: "people", title: "I enjoy helping people", detail: "Customer conversations, coordination, and service", tracks: ["customer-support", "real-estate", "medical-admin"] },
  { id: "create", title: "I enjoy creating content", detail: "Social media, writing, campaigns, and communication", tracks: ["social-media", "content-email", "va-foundations"] },
  { id: "research", title: "I enjoy research and outreach", detail: "Finding prospects, checking information, and booking calls", tracks: ["lead-generation", "real-estate", "customer-support", "freelance-growth"] },
  { id: "detail", title: "I am careful with details and records", detail: "Product data, documents, invoices, and quality checks", tracks: ["ecommerce", "bookkeeping-support", "project-coordination"] },
];

function readProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed as Record<string, unknown>).filter(([key, value]) => typeof key === "string" && typeof value === "boolean")) as ProgressMap;
  } catch {
    return {};
  }
}


function readPractice(): PracticeMap {
  try {
    const raw = localStorage.getItem(PRACTICE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: PracticeMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) continue;
      const item = value as Record<string, unknown>;
      if (typeof item.text !== "string") continue;
      result[key] = { text: item.text.slice(0, 12000), savedAt: typeof item.savedAt === "number" ? item.savedAt : null };
    }
    return result;
  } catch {
    return {};
  }
}

function trackProgress(track: AcademyTrack, progress: ProgressMap) {
  const completed = track.lessons.filter((lesson) => progress[lesson.id]).length;
  return { completed, total: track.lessons.length, percent: Math.round((completed / track.lessons.length) * 100) };
}

export function Academy({ onBack, onUpgrade, session }: { onBack: () => void; onUpgrade: () => void; session: AuthSession | null }) {
  const [view, setView] = useState<AcademyView>("catalog");
  const [tracks, setTracks] = useState<AcademyTrack[]>(FREE_TRACKS);
  const [toolkit, setToolkit] = useState<ToolkitItem[]>(FREE_TOOLKIT);
  const [membership, setMembership] = useState<MembershipState>("free");
  const [membershipMessage, setMembershipMessage] = useState<string | null>(null);
  const isPro = membership === "pro";
  const [tab, setTab] = useState<AcademyTab>("paths");
  const [trackId, setTrackId] = useState(FREE_TRACKS[0].id);
  const [lessonId, setLessonId] = useState(FREE_TRACKS[0].lessons[0].id);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("All levels");
  const [toolCategory, setToolCategory] = useState("All tools");
  const [finderOpen, setFinderOpen] = useState(false);
  const [finderFocus, setFinderFocus] = useState("organize");
  const [progress, setProgress] = useState<ProgressMap>(readProgress);
  const [practiceMap, setPracticeMap] = useState<PracticeMap>(readPractice);
  const [practiceMessage, setPracticeMessage] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<"local" | "syncing" | "synced" | "offline">("local");
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);

  useEffect(() => {
    if (!session) {
      setMembership("free");
      setTracks(FREE_TRACKS);
      setToolkit(FREE_TOOLKIT);
      setMembershipMessage(null);
      return;
    }
    let cancelled = false;
    setMembership("checking");
    setMembershipMessage(null);
    fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({})) as { status?: string; error?: string };
        if (!response.ok) throw new Error(data.error || "Membership verification is unavailable.");
        return data;
      })
      .then(async (billing) => {
        if (cancelled) return;
        if (billing.status !== "active") {
          setMembership("free");
          setTracks(FREE_TRACKS);
          setToolkit(FREE_TOOLKIT);
          return;
        }
        const response = await fetch("/api/academy-content", { headers: { Authorization: `Bearer ${session.access_token}` } });
        const content = await response.json().catch(() => ({})) as { tracks?: AcademyTrack[]; toolkit?: ToolkitItem[]; error?: string };
        if (!response.ok || !Array.isArray(content.tracks) || !Array.isArray(content.toolkit)) {
          throw new Error(content.error || "We could not unlock the full Academy. Your account remains safe on the free preview.");
        }
        if (cancelled) return;
        setTracks(content.tracks);
        setToolkit(content.toolkit);
        setMembership("pro");
      })
      .catch((error) => {
        if (cancelled) return;
        setMembership("free");
        setTracks(FREE_TRACKS);
        setToolkit(FREE_TOOLKIT);
        setMembershipMessage(error instanceof Error ? error.message : "Membership could not be verified. Showing the free preview.");
      });
    return () => { cancelled = true; };
  }, [session?.user.id, session?.access_token]);

  useEffect(() => {
    if (view !== "catalog" || tab === "paths") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view, tab, trackId, lessonId]);

  useEffect(() => {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch { /* Private browsing may block storage; progress still works for this visit. */ }
  }, [progress]);

  useEffect(() => {
    if (!session) { setSyncState("local"); return; }
    let cancelled = false;
    setSyncState("syncing");
    fetch("/api/learner-progress", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Cloud progress is unavailable.");
        return data as { progress?: Record<string, boolean> };
      })
      .then((data) => {
        if (cancelled) return;
        const remote = data.progress && typeof data.progress === "object" ? data.progress : {};
        if (Object.keys(remote).length) setProgress(remote);
        setSyncState("synced");
      })
      .catch(() => { if (!cancelled) setSyncState("offline"); });
    return () => { cancelled = true; };
  }, [session?.user.id, session?.access_token]);

  useEffect(() => {
    if (!session || syncState !== "synced") return;
    const timer = window.setTimeout(() => {
      fetch("/api/learner-progress", {
        method: "PUT",
        headers: { "content-type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ progress }),
      }).then((response) => {
        if (!response.ok) throw new Error("Cloud progress sync failed.");
      }).catch(() => setSyncState("offline"));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [progress, session?.access_token, syncState]);

  const selectedTrack = tracks.find((track) => track.id === trackId) ?? FREE_TRACKS[0];
  const selectedLesson = selectedTrack.lessons.find((lesson) => lesson.id === lessonId) ?? selectedTrack.lessons[0];
  const startTrack = tracks.find((track) => track.id === "start-here-zero-to-va");
  const practiceEntry = practiceMap[selectedLesson.id] ?? { text: "", savedAt: null };
  const practiceIsSaved = Boolean(practiceEntry.savedAt && practiceEntry.text.trim().length >= 60);
  const totalLessons = tracks.reduce((sum, track) => sum + (track.totalLessons ?? track.lessons.length), 0);
  const accessibleLessons = tracks.reduce((sum, track) => sum + track.lessons.length, 0);
  const completedLessons = tracks.flatMap((track) => track.lessons).filter((lesson) => progress[lesson.id]).length;
  const overallPercent = accessibleLessons ? Math.round((completedLessons / accessibleLessons) * 100) : 0;
  const categories = ["All tools", ...Array.from(new Set(TOOLKIT_OUTLINE.map((item) => item.category)))];
  const filteredToolOutline = useMemo(() => TOOLKIT_OUTLINE.filter((item) => {
    const text = `${item.title} ${item.description} ${item.category}`.toLowerCase();
    return (!query.trim() || text.includes(query.trim().toLowerCase())) && (toolCategory === "All tools" || item.category === toolCategory);
  }), [query, toolCategory]);

  const filteredTracks = useMemo(() => tracks.filter((track) => {
    const text = `${track.title} ${track.summary} ${track.category} ${track.skills.join(" ")}`.toLowerCase();
    return (!query.trim() || text.includes(query.trim().toLowerCase())) && (level === "All levels" || track.level === level);
  }), [tracks, query, level]);

  const filteredTools = useMemo(() => toolkit.filter((item) => {
    const text = `${item.title} ${item.description} ${item.category}`.toLowerCase();
    return (!query.trim() || text.includes(query.trim().toLowerCase())) && (toolCategory === "All tools" || item.category === toolCategory);
  }), [toolkit, query, toolCategory]);

  function openTrack(track: AcademyTrack) {
    setTrackId(track.id);
    setLessonId(track.lessons[0].id);
    setPracticeMessage(null);
    setView("track");
    setTab("paths");
  }

  function openLesson(lesson: AcademyLesson) {
    setLessonId(lesson.id);
    setSelectedAnswer(null);
    setQuizChecked(false);
    setPracticeMessage(null);
    setView("lesson");
  }

  function openCourseLesson(trackId: string, lessonId: string) {
    const track = tracks.find((item) => item.id === trackId);
    const lesson = track?.lessons.find((item) => item.id === lessonId);
    if (!track || !lesson) {
      onUpgrade();
      return;
    }
    setTrackId(track.id);
    setLessonId(lesson.id);
    setSelectedAnswer(null);
    setQuizChecked(false);
    setPracticeMessage(null);
    setView("lesson");
    setTab("paths");
  }

  function updatePractice(text: string) {
    const next = { ...practiceMap, [selectedLesson.id]: { text, savedAt: null } };
    setPracticeMap(next);
    setProgress((current) => ({ ...current, [selectedLesson.id]: false }));
    setPracticeMessage(null);
    try { localStorage.setItem(PRACTICE_KEY, JSON.stringify(next)); } catch { /* The practice draft remains in memory for this visit. */ }
  }

  function savePractice() {
    if (practiceEntry.text.trim().length < 60) {
      setPracticeMessage("Please write at least 60 characters. Explain what you did, what you checked, or what you would do next.");
      return;
    }
    const next = { ...practiceMap, [selectedLesson.id]: { text: practiceEntry.text.trim(), savedAt: Date.now() } };
    setPracticeMap(next);
    setPracticeMessage("Practice saved on this device. Your work is not sent to an AI service.");
    try { localStorage.setItem(PRACTICE_KEY, JSON.stringify(next)); } catch { /* The saved draft remains in memory for this visit. */ }
  }

  function completeLesson() {
    if (!quizChecked || selectedAnswer !== selectedLesson.quiz.answer) return;
    if (!practiceIsSaved) {
      setPracticeMessage("Save your practice response first. A lesson is complete only after you try the task and pass the knowledge check.");
      return;
    }
    setProgress((current) => ({ ...current, [selectedLesson.id]: true }));
    const index = selectedTrack.lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
    const next = selectedTrack.lessons[index + 1];
    if (next) {
      setLessonId(next.id);
      setSelectedAnswer(null);
      setQuizChecked(false);
    } else {
      setView("track");
      if (!isPro && (selectedTrack.totalLessons ?? selectedTrack.lessons.length) > selectedTrack.lessons.length) {
        setPracticeMessage("You've completed the free lesson preview for this path. Unlock the complete guided course, assignments, and portfolio projects with Pro.");
      }
    }
  }

  function resetProgress() {
    setProgress({});
    setPracticeMap({});
    try { localStorage.removeItem(PRACTICE_KEY); } catch { /* Storage may be unavailable in private mode. */ }
    setSelectedAnswer(null);
    setQuizChecked(false);
    setPracticeMessage("Learning progress and saved practice drafts were cleared on this device.");
  }

  return (
    <main className="academy-page fade-in">
      <div className="academy-topline">
        <button className="btn btn-text btn-sm" onClick={view === "catalog" ? onBack : () => setView(view === "lesson" ? "track" : "catalog")}>
          <Icon name="arrow" size={16} /> {view === "catalog" ? "Back to InterviewMate" : view === "lesson" ? "Back to learning path" : "All learning paths"}
        </button>
        <span className="academy-brand"><span className="academy-brand-mark">M</span> MASTERY / VA ACADEMY</span>
      </div>

      {view === "catalog" && (
        <>
          <section className="academy-hero">
            <div className="academy-hero-copy">
              <p className="eyebrow">THE CAREER SKILLS LIBRARY</p>
              <h1>Build skills clients <em>pay for.</em></h1>
              <p className="lede">Practical, role-specific training for virtual assistants. Learn the workflow, practise the task, and leave with a template you can use.</p>
              <div className="academy-hero-actions">
                <button className="btn btn-primary" onClick={() => { setTab("paths"); document.getElementById("academy-library")?.scrollIntoView({ behavior: "smooth" }); }}>Explore learning paths <Icon name="arrow" size={16} /></button>
                <button className="btn btn-ghost academy-finder-trigger" onClick={() => setFinderOpen((open) => !open)}>{finderOpen ? "Close path finder" : "Find my path"}</button>
                <span className="academy-proof"><Icon name="check" size={15} /> Learn at your own pace</span>
              </div>
            </div>
            <div className="academy-hero-art" aria-hidden="true">
              <div className="academy-art-orbit orbit-a" /><div className="academy-art-orbit orbit-b" />
              <div className="academy-art-core"><span>VA</span><small>MASTERY</small></div>
              <div className="academy-art-chip chip-one">01 · LEARN</div><div className="academy-art-chip chip-two">02 · PRACTISE</div><div className="academy-art-chip chip-three">03 · DELIVER</div>
            </div>
            <div className="academy-stats">
              <div><strong>{tracks.length.toString().padStart(2, "0")}</strong><span>Career paths</span></div>
              <div><strong>{totalLessons.toString().padStart(2, "0")}</strong><span>Practical lessons</span></div>
              <div><strong>{TOOLKIT_OUTLINE.length.toString().padStart(2, "0")}</strong><span>Ready-to-use tools</span></div>
              <div><strong>{overallPercent}%</strong><span>{isPro ? "Your progress" : "Preview progress"}</span></div>
            </div>
          </section>

          {startTrack && <section className="academy-start-here">
            <div className="academy-start-copy"><span className="academy-kicker">NEW HERE? START WITH THIS PATH</span><h2>No VA experience? That's exactly where to begin.</h2><p>Follow this guided course in order. We explain what a VA does, what device and tools you need, how to practise a niche, build a portfolio, find safe opportunities, and prepare for your first client interview.</p><div className="academy-start-points"><span>01 · Understand the work</span><span>02 · Set up free tools</span><span>03 · Practise and build proof</span><span>04 · Apply and interview</span></div></div>
            <div className="academy-start-action"><strong>{startTrack.lessons.length} beginner lessons</strong><span>No experience required · Start free</span><button className="btn btn-primary" onClick={() => openCourseLesson(startTrack.id, startTrack.lessons[0].id)}>Start from lesson 1 <Icon name="arrow" size={16}/></button></div>
          </section>}

          {finderOpen && <section className="academy-finder">
            <div><span className="academy-kicker">QUICK PATH FINDER</span><h2>What kind of work feels natural to you?</h2><p>Choose the closest match. This is a starting recommendation, not a formal assessment.</p></div>
            <div className="academy-finder-options">{PATH_FINDER_OPTIONS.map((option) => <button key={option.id} className={finderFocus === option.id ? "selected" : ""} onClick={() => setFinderFocus(option.id)}><strong>{option.title}</strong><small>{option.detail}</small></button>)}</div>
            <div className="academy-finder-results"><span className="academy-kicker">SUGGESTED STARTING PATHS</span><div>{(PATH_FINDER_OPTIONS.find((option) => option.id === finderFocus)?.tracks ?? []).map((id) => tracks.find((track) => track.id === id)).filter((track): track is AcademyTrack => Boolean(track)).map((track) => <button key={track.id} onClick={() => openTrack(track)}>{track.title}<Icon name="arrow" size={15} /></button>)}</div></div>
          </section>}

          <section className="academy-progress-card">
            <div className="academy-progress-heading"><div><span className="academy-kicker">{isPro ? "YOUR LEARNING JOURNEY" : "FREE PREVIEW"}</span><h2>{isPro ? "Small lessons. Real capability." : "Try the learning experience first."}</h2></div><strong>{completedLessons}/{accessibleLessons} completed</strong></div>
            <div className="academy-progress-track"><i style={{ width: `${overallPercent}%` }} /></div>
            <div className="academy-progress-foot"><span>{!session ? (overallPercent === 0 ? "Choose a path and start your first lesson." : "Your progress is saved on this device.") : syncState === "syncing" ? "Syncing your learning progress…" : syncState === "synced" ? "Your learning progress is synced to your account." : "Cloud sync is unavailable. Your progress remains saved on this device."}</span><button className="btn btn-text btn-sm" onClick={resetProgress}>Reset progress</button></div>
          </section>

          {!isPro && <section className="academy-free-banner">
            <div><span className="academy-kicker">YOU ARE IN FREE STUDIO</span><h2>See how we teach. Unlock the complete career system when you're ready.</h2><p>Free includes the first three Start Here lessons, one sample lesson in every niche, a few starter templates, and short previews. Pro unlocks all 34 paths, all 88 lessons, the full classroom, complete interview practice, the client launch tools, and the full template vault.</p></div>
            <button className="btn btn-primary" onClick={onUpgrade}>Unlock full Academy <Icon name="lock" size={15}/></button>
          </section>}
          {membershipMessage && <div className="academy-membership-note" role="status">{membershipMessage} You're seeing the free preview until your membership can be verified.</div>}
          {membership === "checking" && <div className="academy-membership-note" role="status">Checking your membership securely… Your learning preview remains available while we verify access.</div>}

          <section id="academy-library" className="academy-library">
            <div className="academy-section-heading">
              <div><p className="eyebrow">CHOOSE YOUR SPECIALISATION</p><h2>Explore learning paths</h2><p className="muted">Start with the fundamentals or specialise in a service clients already hire for.</p></div>
              <div className="academy-tabs academy-tabs-expanded" role="tablist" aria-label="Academy content">
                {([
                  ["paths", "Learning paths"], ["practice", "Practice lab"], ["interview", "Interview gym"],
                  ["launch", "Client launchpad"], ["videos", "Original classroom"], ["toolkit", "Template vault"], ["membership", "Membership"]
                ] as [AcademyTab, string][]).map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => { setTab(id); if (!isPro && ["practice", "interview", "launch", "videos"].includes(id)) { /* teaser preview remains open */ } }}>{label}{!isPro && ["practice", "interview", "launch", "videos"].includes(id) && <span className="academy-tab-pro">PRO</span>}</button>)}
              </div>
            </div>
            {(tab === "paths" || tab === "toolkit") && (
            <div className="academy-filters">
              <label className="academy-search"><Icon name="spark" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tab === "paths" ? "Search skills, roles, or topics…" : "Search templates…"} /></label>
              {tab === "paths" ? (
                <div className="academy-filter-pills" aria-label="Filter by level">{["All levels", "Beginner", "Intermediate"].map((item) => <button key={item} className={level === item ? "active" : ""} onClick={() => setLevel(item)}>{item}</button>)}</div>
              ) : (
                <select className="select academy-select" value={toolCategory} onChange={(event) => setToolCategory(event.target.value)} aria-label="Filter template category">{categories.map((item) => <option key={item}>{item}</option>)}</select>
              )}
            </div>
            )}

            {tab === "paths" ? (
              <div className="academy-grid">
                {filteredTracks.map((track, index) => {
                  const p = trackProgress(track, progress);
                  return <article className={`academy-course-card ${track.id === "start-here-zero-to-va" ? "start-course" : ""}`} key={track.id}>
                    <div className={`academy-course-art art-${index % 5}`}><span className="academy-course-number">{String(index + 1).padStart(2, "0")}</span><span className="academy-course-category">{track.category}</span><div className="academy-course-glyph">{track.title.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div></div>
                    <div className="academy-course-body">
                      <div className="academy-course-meta"><span>{track.id === "start-here-zero-to-va" ? "START HERE" : track.level}</span><span>{track.minutes} min</span><span>{track.totalLessons ?? track.lessons.length} lessons</span>{!isPro && <span className="academy-preview-tag">{track.lessons.length} free preview</span>}</div>
                      <h3>{track.title}</h3><p>{track.summary}</p>
                      <div className="academy-skill-tags">{track.skills.slice(0, 3).map((skill) => <span key={skill}>{skill}</span>)}</div>
                      <div className="academy-course-progress"><div><span>{isPro ? (p.completed === p.total ? "Path completed" : `${p.completed} of ${p.total} lessons`) : (p.completed === p.total ? "Free preview completed" : `${p.completed} of ${p.total} preview lessons`)}</span><b>{p.percent}%</b></div><i><em style={{ width: `${p.percent}%` }} /></i></div>
                      <button className="academy-course-open" onClick={() => openTrack(track)}>{p.completed > 0 ? "Continue preview" : "Explore path"}<Icon name="arrow" size={16} /></button>
                    </div>
                  </article>;
                })}
                {filteredTracks.length === 0 && <div className="academy-empty">No paths match that search. Try a broader skill or role.</div>}
              </div>
            ) : tab === "toolkit" ? (
              <div className="toolkit-grid">
                {filteredTools.map((item) => <article className="toolkit-card" key={item.id}><div className="toolkit-card-top"><span className="toolkit-icon"><Icon name="file" size={19} /></span><span className="badge">{item.category}</span></div><h3>{item.title}</h3><p>{item.description}</p><pre>{item.content}</pre><CopyButton text={item.content} label="Copy template" /></article>)}
                {!isPro && filteredToolOutline.filter((item) => !FREE_TOOLKIT.some((free) => free.id === item.id)).map((item) => <article className="toolkit-card toolkit-locked" key={item.id}><div className="toolkit-card-top"><span className="toolkit-icon"><Icon name="lock" size={19} /></span><span className="badge">PRO TEMPLATE</span></div><h3>{item.title}</h3><p>{item.description}</p><div className="toolkit-lock-copy">The complete editable checklist and copy-ready template are included in Pro.</div><button className="btn btn-ghost" onClick={onUpgrade}>Unlock template <Icon name="arrow" size={14}/></button></article>)}
                {filteredTools.length === 0 && filteredToolOutline.length === 0 && <div className="academy-empty">No templates match that search.</div>}
              </div>
            ) : <AcademyStudio tab={tab} onOpenLesson={openCourseLesson} tracks={tracks} isPro={isPro} onUpgrade={onUpgrade} />}
          </section>
          <section className="academy-note"><Icon name="shield" size={18} /><p><strong>Built for responsible client work.</strong> Lessons teach practical workflows, not professional licensing. Always follow your client's policies, local laws, platform rules, and role boundaries—especially for finance, healthcare, and personal data.</p></section>
        </>
      )}

      {view === "track" && (
        <section className="academy-detail">
          <div className="academy-detail-hero">
            <span className="academy-kicker">LEARNING PATH / {selectedTrack.category.toUpperCase()}</span>
            <div className="academy-course-meta"><span>{selectedTrack.level}</span><span>{selectedTrack.minutes} min total</span><span>{selectedTrack.totalLessons ?? selectedTrack.lessons.length} lessons</span>{!isPro && <span className="academy-preview-tag">{selectedTrack.lessons.length} free preview</span>}</div>
            <h1>{selectedTrack.title}</h1><p className="lede">{selectedTrack.summary}</p>
            <div className="academy-outcome"><Icon name="check" size={18} /><span><b>By the end:</b> {selectedTrack.outcome}</span></div>
          </div>
          {practiceMessage && <div className="academy-membership-note" role="status"><b>Free preview completed.</b> {practiceMessage} <button className="btn btn-primary btn-sm" onClick={onUpgrade}>Unlock Pro <Icon name="lock" size={13}/></button></div>}
          {selectedTrack.starterKit && <section className="academy-starter-kit">
            <div className="academy-starter-kit-head"><span className="academy-kicker">BEFORE YOU BEGIN</span><h2>Your tools and first practice project</h2><p>Start with the tools you already have and practise using sample data. The free preview covers the first steps; Pro unlocks the complete niche workflows and advanced practice projects.</p></div>
            <div className="academy-starter-tools">{selectedTrack.starterKit.tools.map((tool) => <article key={tool.name}><b>{tool.name}</b><p>{tool.purpose}</p><small>{tool.access}</small></article>)}</div>
            <div className="academy-starter-projects"><article><span>YOUR FIRST PROJECT</span><p>{selectedTrack.starterKit.firstProject}</p></article><article><span>PORTFOLIO PROOF</span><p>{selectedTrack.starterKit.portfolioProof}</p></article></div>
            <div className="academy-starter-checks"><b>Before applying, check that you can:</b>{selectedTrack.starterKit.clientReadyChecklist.map((item) => <span key={item}><Icon name="check" size={14}/>{item}</span>)}</div>
          </section>}
          <div className="academy-detail-columns">
            <div className="academy-lesson-list"><div className="academy-subhead"><h2>Course curriculum</h2><span>{isPro ? `${trackProgress(selectedTrack, progress).completed}/${selectedTrack.lessons.length} complete` : `${trackProgress(selectedTrack, progress).completed}/${selectedTrack.lessons.length} preview complete · ${Math.max(0, (selectedTrack.totalLessons ?? selectedTrack.lessons.length) - selectedTrack.lessons.length)} locked`}</span></div>
              {(selectedTrack.lessonOutline ?? selectedTrack.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title, minutes: lesson.minutes }))).map((outline, index) => {
                const lesson = selectedTrack.lessons.find((item) => item.id === outline.id);
                return lesson
                  ? <button className="academy-lesson-row" key={outline.id} onClick={() => openLesson(lesson)}><span className={`academy-lesson-index ${progress[lesson.id] ? "done" : ""}`}>{progress[lesson.id] ? <Icon name="check" size={15} /> : String(index + 1).padStart(2, "0")}</span><span className="academy-lesson-copy"><strong>{outline.title}</strong><small>{outline.minutes} min · {isPro ? "Guided lesson + exercise + assessment" : "Free preview lesson"}</small></span><Icon name="arrow" size={16} /></button>
                  : <button className="academy-lesson-row academy-lesson-locked" key={outline.id} onClick={onUpgrade}><span className="academy-lesson-index locked"><Icon name="lock" size={14}/></span><span className="academy-lesson-copy"><strong>{outline.title}</strong><small>{outline.minutes} min · Full guided lesson, exercise, and assessment</small></span><span className="academy-unlock-label">PRO <Icon name="arrow" size={13}/></span></button>;
              })}
            </div>
            <aside className="academy-side-card"><span className="academy-kicker">SKILLS YOU'LL PRACTISE</span><div className="academy-side-skills">{selectedTrack.skills.map((skill) => <span key={skill}><Icon name="check" size={14} />{skill}</span>)}</div><div className="academy-side-divider" /><strong>How to get the most from this path</strong><p>Read the workflow, complete the exercise using a realistic scenario, then pass the knowledge check. Copy the templates and adapt them to each client's process.</p><div className="academy-side-progress"><b>{trackProgress(selectedTrack, progress).percent}%</b><span>{isPro ? "Path progress" : "Free preview progress"}</span></div>{!isPro && (selectedTrack.totalLessons ?? selectedTrack.lessons.length) > selectedTrack.lessons.length && <button className="btn btn-primary academy-side-upgrade" onClick={onUpgrade}>Unlock all {selectedTrack.totalLessons} lessons <Icon name="lock" size={14}/></button>}</aside>
          </div>
        </section>
      )}

      {view === "lesson" && (
        <section className="academy-lesson-page">
          <div className="academy-lesson-header"><span className="academy-kicker">{selectedTrack.title.toUpperCase()} / LESSON {selectedTrack.lessons.findIndex((lesson) => lesson.id === selectedLesson.id) + 1}</span><span className="badge">{selectedLesson.minutes} MIN READ</span></div>
          <h1>{selectedLesson.title}</h1><p className="lede">{selectedLesson.goal}</p>
          {selectedLesson.tools && selectedLesson.tools.length > 0 && <section className="academy-lesson-tools"><span className="academy-kicker">TOOLS YOU WILL NEED</span><div>{selectedLesson.tools.map((tool) => <span key={tool}>{tool}</span>)}</div></section>}
          {selectedLesson.setupSteps && selectedLesson.setupSteps.length > 0 && <section className="academy-step-guide"><span className="academy-kicker">FOLLOW THESE STEPS IN ORDER</span><ol>{selectedLesson.setupSteps.map((step, index) => <li key={step}><b>{String(index + 1).padStart(2, "0")}</b><span>{step}</span></li>)}</ol></section>}
          <div className="academy-lesson-content">
            {selectedLesson.sections.map((section, index) => <article className="academy-content-section" key={section.heading}><span className="academy-content-number">0{index + 1}</span><div><h2>{section.heading}</h2><p>{section.body}</p>{section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}</div></article>)}
          </div>
          <div className="academy-exercise"><span className="academy-kicker">PUT IT INTO PRACTICE</span><h2>Your exercise</h2><p>{selectedLesson.exercise}</p>{selectedLesson.deliverable && <div className="academy-deliverable"><b>What you should finish:</b> {selectedLesson.deliverable}</div>}</div>
          <section className="academy-practice-submit"><div><span className="academy-kicker">YOUR WORKSPACE</span><h2>Show what you learned</h2><p>Write what you created, the steps you followed, and what you checked. This saves on this device only. It is not sent to Gemini or another AI service.</p></div><textarea value={practiceEntry.text} onChange={(event) => updatePractice(event.target.value)} rows={6} maxLength={12000} placeholder="I started by…
I used…
I checked…
One thing I would improve is…" aria-label="Write your practice work"/><div className="academy-practice-actions"><span>{practiceEntry.text.trim().length} / 60 minimum characters {practiceIsSaved ? "· Saved" : "· Not saved yet"}</span><button className="btn btn-primary" onClick={savePractice}>Save my practice <Icon name="check" size={15}/></button></div>{practiceMessage && <p className={`academy-practice-message ${practiceIsSaved ? "saved" : ""}`} role="status">{practiceMessage}</p>}{selectedLesson.qualityChecks && selectedLesson.qualityChecks.length > 0 && <div className="academy-quality-checks"><b>Check your work before moving on</b><ul>{selectedLesson.qualityChecks.map((check) => <li key={check}>{check}</li>)}</ul></div>}</section>
          {selectedLesson.template && <div className="academy-template-panel"><div><span className="academy-kicker">TAKEAWAY TEMPLATE</span><h2>{selectedLesson.template.title}</h2><p className="muted">Copy this starting point and adapt it to your client's tools and process.</p></div><pre>{selectedLesson.template.content}</pre><CopyButton text={selectedLesson.template.content} label="Copy this template" /></div>}
          <div className="academy-quiz"><span className="academy-kicker">KNOWLEDGE CHECK</span><h2>{selectedLesson.quiz.question}</h2><div className="academy-quiz-options">{selectedLesson.quiz.options.map((option, index) => <button key={option} className={selectedAnswer === index ? "selected" : ""} aria-pressed={selectedAnswer === index} onClick={() => { setSelectedAnswer(index); setQuizChecked(false); }}><span>{String.fromCharCode(65 + index)}</span>{option}</button>)}</div>
            {quizChecked && <div className={`academy-quiz-feedback ${selectedAnswer === selectedLesson.quiz.answer ? "correct" : "incorrect"}`}><strong>{selectedAnswer === selectedLesson.quiz.answer ? "Correct — well done." : "Not quite. Give it another try."}</strong><p>{selectedLesson.quiz.explanation}</p></div>}
            <p className="academy-completion-hint">To complete this lesson: save at least 60 characters in your practice workspace and choose the correct quiz answer.</p>
            <div className="academy-quiz-actions"><button className="btn btn-ghost" disabled={selectedAnswer === null} onClick={() => setQuizChecked(true)}>Check answer</button><button className="btn btn-primary" disabled={!quizChecked || selectedAnswer !== selectedLesson.quiz.answer || !practiceIsSaved} onClick={completeLesson}>{progress[selectedLesson.id] ? "Completed ✓" : "Complete lesson"}<Icon name="arrow" size={16} /></button></div>
          </div>
        </section>
      )}
    </main>
  );
}
