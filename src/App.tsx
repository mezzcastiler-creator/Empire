import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnalysisResult, ExtractResult, GenerateRequest, Language, Materials, QuestionSet } from "../shared/types";
import { normalizeAnalysis, normalizeExtract, normalizeQuestions } from "../shared/validate";
import { AppError, PREVIEW, generate, getStatus } from "./lib/api";
import { buildLocalAnalysis, buildLocalExtract, buildLocalQuestions } from "./lib/localCareerCoach";
import { mergeCounts, redact, type RedactionCounts } from "./lib/redact";
import { initialDraft, type Draft } from "./state";
import { DEMO_PERSON, DEMO_PROFILE } from "./live/demo";
import { resumeQuestions } from "./lib/resumeQuestions";
import { useProAccess } from "./lib/useProAccess";
import type { ScriptedQuestion } from "./components/DemoInterview";
import { Landing } from "./components/Landing";
import { Stepper } from "./components/Stepper";
import { Working } from "./components/Working";
import { ProFeatureGate } from "./components/ProFeatureGate";
import type { ResultStage, SectionState } from "./components/Results";
import type { AccountNotice, AccountTab } from "./components/AccountCenter";
import type { ToolId } from "./components/CareerTools";
import { Notice } from "./components/ui";
import { ScrollRail } from "./components/ScrollRail";
// Stylesheets of the screens below stay in the first stylesheet, in their original cascade order,
// so loading a screen's code later never changes how anything looks.
import "./components/interview.css";
import "./components/setup-check.css";
import { completeAuthRedirect, restoreSession, type AuthSession } from "./lib/auth";
import { useTaglish } from "./lib/lang";
import { pathFor, routeFromLocation, safeView, type LegalDoc } from "./lib/routes";
import { applyPageMeta, pageMetaForView } from "./lib/page-head";
import { NotFound } from "./components/NotFound";
import { TOOL_CATALOG } from "./careers/catalog";
import type { JobGoal } from "./goals/goals";

const TOOL_COUNT = TOOL_CATALOG.length;

// The Academy carries the full lesson catalogue, so it loads only when opened.
// Every screen except the home page loads on first use, so a phone downloads only what it shows.
const ResumeStep = lazy(() => import("./components/ResumeStep").then((m) => ({ default: m.ResumeStep })));
const RoleStep = lazy(() => import("./components/RoleStep").then((m) => ({ default: m.RoleStep })));
const ReviewStep = lazy(() => import("./components/ReviewStep").then((m) => ({ default: m.ReviewStep })));
const ProfileEditor = lazy(() => import("./components/ProfileEditor").then((m) => ({ default: m.ProfileEditor })));
const Hub = lazy(() => import("./components/Hub").then((m) => ({ default: m.Hub })));
const DemoInterview = lazy(() => import("./components/DemoInterview").then((m) => ({ default: m.DemoInterview })));
const LiveCopilot = lazy(() => import("./components/LiveCopilot").then((m) => ({ default: m.LiveCopilot })));
const Results = lazy(() => import("./components/Results").then((m) => ({ default: m.Results })));
const MicTest = lazy(() => import("./components/MicTest").then((m) => ({ default: m.MicTest })));
const AccountCenter = lazy(() => import("./components/AccountCenter").then((m) => ({ default: m.AccountCenter })));
const PlansPage = lazy(() => import("./components/PlansPage").then((m) => ({ default: m.PlansPage })));
const LegalPage = lazy(() => import("./components/LegalPage").then((m) => ({ default: m.LegalPage })));
const SetupCheck = lazy(() => import("./components/SetupCheck").then((m) => ({ default: m.SetupCheck })));
const AdminPayments = lazy(() => import("./components/AdminPayments").then((m) => ({ default: m.AdminPayments })));
const viewLoading = <p className="faint view-loading" role="status" style={{ padding: "48px 0", textAlign: "center" }}>Opening…</p>;
const CareerTools = lazy(() => import("./components/CareerTools").then((module) => ({ default: module.CareerTools })));
const Academy = lazy(() => import("./components/Academy").then((m) => ({ default: m.Academy })));
// The interview coach (practice, 12 lessons, progress) also loads only when opened.
const InterviewCoach = lazy(() => import("./components/InterviewCoach"));
// Job goals and the career journey page keep their data on this device and load only when opened.
const GoalWorkspace = lazy(() => import("./components/GoalWorkspace").then((m) => ({ default: m.GoalWorkspace })));
const CareerJourney = lazy(() => import("./components/CareerJourney").then((m) => ({ default: m.CareerJourney })));

type View = "goals" | "journey" | "coach" | "setup-check" | "admin" | "notfound" | "plans" | "tools" | "landing" | "demo" | "demo-live" | "resume-demo" | "mictest" | "resume" | "role" | "review" | "extracting" | "profile" | "hub" | "live" | "practice" | "prep" | "academy" | "legal";

const idle = <T,>(): SectionState<T> => ({ status: "idle", progress: 0 });
const errorMessage = (err: unknown) => (err instanceof AppError ? err.message : "Something unexpected went wrong. Please try again.");

/** Questions from their own resume that free members can practise before Pro (matches the Free plan's 3 Interview Gym questions). */
const FREE_RESUME_QUESTIONS = 3;

export default function App() {
  // Each main screen has its own address (/academy, /plans, /privacy…); owners open /?setup-check
  // to test their settings before launch.
  const [firstRoute] = useState(() => (typeof window !== "undefined" ? routeFromLocation(window.location.pathname, window.location.search) : { view: "landing" }));
  const [view, setView] = useState<View>(firstRoute.view as View);
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(firstRoute.legal ?? "privacy");
  const [legalBack, setLegalBack] = useState<View>("landing");
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [taglish, setTaglish] = useTaglish();
  const [accountTab, setAccountTab] = useState<AccountTab>("signin");
  const [accountNotice, setAccountNotice] = useState<AccountNotice | null>(null);
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [profile, setProfile] = useState<ExtractResult | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SectionState<AnalysisResult>>(idle);
  const [behavioral, setBehavioral] = useState<SectionState<QuestionSet>>(idle);
  const [role, setRole] = useState<SectionState<QuestionSet>>(idle);
  const [prepLanguage, setPrepLanguage] = useState<Language>("english");
  const [localPrep, setLocalPrep] = useState(false);
  // Voice-processing consent: separate from the AI data consent, kept in memory for this visit only.
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [micTestBack, setMicTestBack] = useState<View>("landing");
  const [academyBack, setAcademyBack] = useState<View>("landing");
  const [academyTrack, setAcademyTrack] = useState<string | undefined>(undefined);
  const [toolsBack, setToolsBack] = useState<View>("landing");
  const [plansBack, setPlansBack] = useState<View>("landing");
  const [initialTool, setInitialTool] = useState<ToolId | undefined>(undefined);
  const openMicTest = (from: View) => {
    setMicTestBack(from);
    setView("mictest");
  };
  const openAcademy = (from: View, trackId?: string) => {
    if (from !== "academy") setAcademyBack(from);
    setAcademyTrack(trackId);
    setView("academy");
  };
  const openTools = (from: View, tool?: ToolId) => {
    if (from !== "tools") setToolsBack(from);
    setInitialTool(tool);
    setView("tools");
  };
  const [coachBack, setCoachBack] = useState<View>("landing");
  const [coachTab, setCoachTab] = useState<"practice" | "learn" | "progress">("practice");
  const [coachGoalId, setCoachGoalId] = useState<string | undefined>(undefined);
  const openCoach = (from: View, tab: "practice" | "learn" | "progress" = "practice", goalId?: string) => {
    if (from !== "coach") setCoachBack(from);
    setCoachTab(tab);
    setCoachGoalId(goalId);
    setView("coach");
  };
  const [goalsBack, setGoalsBack] = useState<View>("landing");
  const [openGoalId, setOpenGoalId] = useState<string | undefined>(undefined);
  const openGoals = (from: View, goalId?: string) => {
    if (from !== "goals") setGoalsBack(from);
    setOpenGoalId(goalId);
    setView("goals");
  };
  const [journeyBack, setJourneyBack] = useState<View>("landing");
  const openJourney = (from: View) => {
    if (from !== "journey") setJourneyBack(from);
    setView("journey");
  };
  const openPlans = (from: View) => {
    if (from !== "plans") setPlansBack(from);
    setView("plans");
  };
  const openLegal = (from: View, doc: LegalDoc) => {
    if (from !== "legal") setLegalBack(from);
    setLegalDoc(doc);
    setView("legal");
  };
  const profileRef = useRef<ExtractResult | null>(null);
  // Keep the address bar in step with the screen, so the phone's Back button goes to the
  // previous screen instead of leaving the site.
  const fromHistory = useRef(true);
  const shown = useRef({ view, legalDoc });
  shown.current = { view, legalDoc };
  useEffect(() => {
    const state = { v: view, legal: legalDoc };
    if (fromHistory.current) {
      // First screen, or one reached with Back/Forward: label this entry, change nothing else
      // (payment and sign-in links still need their ?query and #fragment).
      fromHistory.current = false;
      window.history.replaceState(state, "", window.location.href);
      return;
    }
    // "Page not found" keeps the address that was typed; it is only ever reached from the address bar.
    if (view === "notfound") return;
    const path = pathFor(view, legalDoc);
    const current = window.history.state as { v?: string; legal?: string } | null;
    if (current?.v === view && current?.legal === legalDoc && window.location.pathname === path) return;
    if (view === "extracting") window.history.replaceState(state, "", path);
    else window.history.pushState(state, "", path);
  }, [view, legalDoc]);
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const saved = event.state as { v?: View; legal?: LegalDoc } | null;
      const route = routeFromLocation(window.location.pathname, window.location.search);
      const nextView = safeView(saved?.v ?? route.view, !!profileRef.current) as View;
      const nextLegal = saved?.legal ?? route.legal ?? "privacy";
      // Only a real change re-runs the address effect, which must then relabel, not push.
      if (nextView !== shown.current.view || nextLegal !== shown.current.legalDoc) fromHistory.current = true;
      setAccountOpen(false);
      setLegalDoc(nextLegal);
      setView(nextView);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // Tab title, description and canonical link for this screen (the server sends them for the first address).
  useEffect(() => {
    applyPageMeta(pageMetaForView(view, legalDoc, window.location.pathname));
  }, [view, legalDoc]);
  const aborts = useRef<AbortController[]>([]);
  // Practice questions are built from the resume on this device; a new seed gives a different set.
  const [questionSeed, setQuestionSeed] = useState(() => Math.floor(Math.random() * 100000));
  const toScripted = (q: ReturnType<typeof resumeQuestions>[number]): ScriptedQuestion => ({ question: q.question, focus: q.focus, kind: q.kind, why: q.why });
  const ownQuestions = useMemo(() => (profile ? resumeQuestions(profile, { seed: questionSeed }).map(toScripted) : []), [profile, questionSeed]);
  const sampleQuestions = useMemo(() => resumeQuestions(DEMO_PROFILE, { seed: questionSeed, count: 6 }).map(toScripted), [questionSeed]);
  const proAccess = useProAccess(authSession);

  const update = useCallback((patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch })), []);
  useEffect(() => {
    // A new screen starts at its top at once (no animated scroll up from the previous screen).
    window.scrollTo({ top: 0, behavior: "instant" });
    setMobileMenuOpen(false);
  }, [view]);
  // The phone menu closes with Escape (focus goes back to its button) and when the account window opens.
  const menuToggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileMenuOpen(false);
      menuToggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);
  useEffect(() => {
    if (accountOpen) setMobileMenuOpen(false);
  }, [accountOpen]);

  useEffect(() => {
    // An email link (confirm sign-up or reset password) lands here with tokens in the URL fragment.
    completeAuthRedirect().then((redirect) => {
      if (redirect.kind === "signed-in") {
        setAuthSession(redirect.session);
        setAccountNotice(redirect.type === "recovery" ? { kind: "info", text: "Choose a new password to finish resetting it." } : { kind: "ok", text: "Your email is confirmed and you're signed in." });
        setAccountTab(redirect.type === "recovery" ? "reset" : "plans");
        setAccountOpen(true);
        return;
      }
      if (redirect.kind === "error") {
        setAccountNotice({ kind: "error", text: redirect.message });
        setAccountTab(redirect.code === "otp_expired" ? "forgot" : "signin");
        setAccountOpen(true);
      }
      restoreSession().then(setAuthSession);
    });
  }, []);

  useEffect(() => {
    if (!authSession) return;
    // Refresh a minute before the sign-in expires. If a refresh could not reach the service
    // (offline), restoreSession keeps the session and this tries again in 30 seconds.
    const refreshIn = Math.max(30_000, authSession.expires_at * 1000 - Date.now() - 60_000);
    const timer = window.setTimeout(() => { restoreSession().then(setAuthSession); }, refreshIn);
    return () => window.clearTimeout(timer);
  }, [authSession]);

  // Nothing is saved, so warn before leaving with work in progress.
  useEffect(() => {
    const dirty = draft.resume !== null;
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [draft.resume]);

  // Everything that leaves the browser is built here, after redaction.
  const { materials, counts } = useMemo((): { materials: Materials; counts: RedactionCounts } => {
    const name = draft.name.trim();
    const r = redact(draft.resume?.text ?? "", { name });
    let total = r.counts;
    const extraSources = draft.extras
      .filter((e) => e.text.trim())
      .map((e) => {
        const x = redact(e.text, { name });
        total = mergeCounts(total, x.counts);
        return { label: e.kind, text: x.text };
      });
    const note = redact(draft.note, { name });
    total = mergeCounts(total, note.counts);
    const job = redact(draft.job.text, { keepLinks: true });
    return {
      materials: { resumeText: r.text, jobText: job.text, jobUrl: draft.job.url.trim() || undefined, extraSources, note: note.text.trim() || undefined },
      counts: total,
    };
  }, [draft.resume, draft.extras, draft.note, draft.job.text, draft.job.url, draft.name]);

  function abortAll() {
    aborts.current.forEach((a) => a.abort());
    aborts.current = [];
  }

  async function runExtract() {
    setExtractError(null);
    setView("extracting");
    const ac = new AbortController();
    aborts.current.push(ac);
    try {
      const status = await getStatus();
      if (PREVIEW || !status?.aiConfigured || status.tier !== "paid") {
        const localProfile = buildLocalExtract(materials);
        setProfile(localProfile);
        profileRef.current = localProfile;
        setAnalysis(idle());
        setBehavioral(idle());
        setRole(idle());
        setLocalPrep(true);
        setView("profile");
        return;
      }
      const result = await generate({ stage: "extract", language: draft.language, materials }, normalizeExtract, { signal: ac.signal });
      setProfile(result);
      profileRef.current = result;
      // A new profile invalidates any earlier preparation brief.
      setAnalysis(idle());
      setBehavioral(idle());
      setRole(idle());
      setLocalPrep(false);
      setView("profile");
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      if (err instanceof AppError && ["not_configured", "privacy_restricted", "subscription_required"].includes(err.code)) {
        const localProfile = buildLocalExtract(materials);
        setProfile(localProfile);
        profileRef.current = localProfile;
        setAnalysis(idle());
        setBehavioral(idle());
        setRole(idle());
        setLocalPrep(true);
        setView("profile");
        return;
      }
      setExtractError(errorMessage(err));
      setView("review");
    }
  }

  const runStage = useCallback(
    async (stage: ResultStage, language: Language) => {
      const p = profileRef.current;
      if (!p) return;
      const set = (stage === "analysis" ? setAnalysis : stage === "behavioral" ? setBehavioral : setRole) as (
        s: SectionState<unknown> | ((s: SectionState<unknown>) => SectionState<unknown>),
      ) => void;
      set({ status: "loading", progress: 0 });
      const status = await getStatus();
      if (PREVIEW || !status?.aiConfigured || status.tier !== "paid") {
        const localData = stage === "analysis" ? buildLocalAnalysis(p) : buildLocalQuestions(p, stage, language);
        set({ status: "done", data: localData, progress: 0 });
        setLocalPrep(true);
        return;
      }
      const ac = new AbortController();
      aborts.current.push(ac);
      const req: GenerateRequest = { stage, language, materials, profile: p };
      const onProgress = (n: number) => set((s) => ({ ...s, progress: n }));
      try {
        const data =
          stage === "analysis"
            ? await generate(req, normalizeAnalysis, { signal: ac.signal, onProgress })
            : await generate(req, normalizeQuestions, { signal: ac.signal, onProgress });
        if (stage !== "analysis" && (data as QuestionSet).questions.length === 0) throw new AppError("No questions came back. Please try again.");
        set({ status: "done", data, progress: 0 });
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        if (err instanceof AppError && ["not_configured", "privacy_restricted", "subscription_required"].includes(err.code)) {
          const localData = stage === "analysis" ? buildLocalAnalysis(p) : buildLocalQuestions(p, stage, language);
          set({ status: "done", data: localData, progress: 0 });
          setLocalPrep(true);
          return;
        }
        set({ status: "error", error: errorMessage(err), progress: 0 });
      }
    },
    [materials],
  );

  function runPrep(language: Language) {
    abortAll();
    setLocalPrep(false);
    setPrepLanguage(language);
    runStage("role", language);
    runStage("analysis", language);
    runStage("behavioral", language);
  }

  function openPrep() {
    setView("prep");
  }

  function restart() {
    abortAll();
    setDraft(initialDraft());
    setProfile(null);
    profileRef.current = null;
    setAnalysis(idle());
    setBehavioral(idle());
    setRole(idle());
    setView("landing");
  }

  /** Opens the interview setup with a job goal's description (and its saved, masked resume) filled in. */
  function openGoalInSetup(goal: JobGoal) {
    update({
      job: { mode: "paste", url: goal.jobUrl, text: goal.jobText, title: goal.title, status: "idle" },
      ...(goal.resume ? { resume: { text: goal.resume.text, fileName: goal.resume.fileName, source: "paste" as const } } : {}),
    });
    setView(goal.resume ? "review" : "resume");
  }

  const stepIndex = view === "resume" ? 0 : view === "role" ? 1 : view === "review" || view === "extracting" || view === "profile" ? 2 : -1;
  const home = () => setView(profile ? "hub" : "landing");

  return (
    <div className={`shell${view === "landing" ? " is-landing" : ""}`}>
      <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); document.getElementById("main-content")?.focus(); }}>Skip to content</a>
      <header className="topbar">
        <button className="brand" onClick={home}>
          <span className="brand-mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 13.5c3.2 0 4.1-3.6 6.2-6.2C9.9 5.2 11.6 4 14 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="13.6" cy="4" r="1.9" fill="#e9793a" /></svg>
          </span>
          <span className="brand-name">
            InterviewMate<span className="sr-only"> </span><sup>AI</sup>
          </span>
          <span className="sr-only"> home</span>
        </button>
        <nav className="topbar-actions desktop-nav" aria-label="Main navigation">
          {view !== "coach" && <button className="top-link coach-nav-link" onClick={() => openCoach(view)}>Interview coach</button>}
          {view !== "academy" && <button className="top-link academy-nav-link" onClick={() => openAcademy(view)}>VA Academy</button>}
          {view !== "tools" && <button className="top-link" onClick={() => openTools(view)}>Career tools</button>}
          {view !== "goals" && <button className="top-link goals-nav-link" onClick={() => openGoals(view)}>Job goals</button>}
          {view !== "journey" && <button className="top-link journey-nav-link" onClick={() => openJourney(view)}>My journey</button>}
          <button className="top-link pro-link" onClick={() => openPlans(view)}>Membership</button>
          <button className="top-link account-link" onClick={() => { setAccountTab(authSession ? "plans" : "signin"); setAccountOpen(true); }}>{authSession ? "My account" : "Sign in / Register"}</button>
          {view === "landing" && <button className="top-link setup-nav-link" onClick={() => setView("resume")}>Interview setup</button>}
          {profile && view !== "hub" && view !== "landing" && view !== "academy" && (
            <button className="top-link" onClick={() => setView("hub")}>My interview</button>
          )}
        </nav>
        <button className="lang-switch" type="button" role="switch" aria-checked={taglish} aria-label="Tagalog help" onClick={() => setTaglish(!taglish)} title={taglish ? "Tagalog help is on. Tap to show English only." : "Show Tagalog help under the English text"}>
          <span className="lang-switch-track" aria-hidden="true"><i /></span>
          <span className="lang-switch-label">Tagalog<span className="lang-switch-word"> help</span></span>
        </button>
        <button className="mobile-plans-button" onClick={() => openPlans(view)} aria-label="Compare membership plans">Plans</button>
        <button className="mobile-account-button" onClick={() => { setAccountTab(authSession ? "plans" : "signin"); setAccountOpen(true); }} aria-label={authSession ? "Open my account" : "Sign in or register"}>
          {authSession ? "Account" : "Sign in"}
        </button>
        <button ref={menuToggle} className="mobile-menu-toggle" type="button" aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileMenuOpen} aria-controls="mobile-main-menu" onClick={() => setMobileMenuOpen((open) => !open)}>
          <span aria-hidden="true">{mobileMenuOpen ? "×" : "☰"}</span>
        </button>
        {mobileMenuOpen && (
          <nav id="mobile-main-menu" className="mobile-main-menu" aria-label="Mobile navigation">
            {view !== "coach" && <button onClick={() => openCoach(view)}>Interview coach <span>Practise questions and get AI feedback</span></button>}
            {view !== "coach" && <button onClick={() => openCoach(view, "learn")}>Interview lessons <span>12 beginner lessons: STAR, tell me about yourself…</span></button>}
            {view !== "academy" && <button onClick={() => openAcademy(view)}>VA Academy <span>Learn skills and build your portfolio</span></button>}
            {view !== "tools" && <button onClick={() => openTools(view)}>Career tools <span>{TOOL_COUNT} free tools: first-client roadmap, practice client tasks, scam checker…</span></button>}
            {view !== "goals" && <button onClick={() => openGoals(view)}>Job goals <span>Prepare for one job post at a time</span></button>}
            {view !== "journey" && <button onClick={() => openJourney(view)}>My career journey <span>Your readiness, history and next steps</span></button>}
            {view === "landing" && <button onClick={() => setView("resume")}>Interview setup <span>Prepare using your own background</span></button>}
            {profile && view !== "hub" && <button onClick={() => setView("hub")}>My interview <span>Open your interview workspace</span></button>}
            <button onClick={() => openPlans(view)}>Membership & pricing <span>Compare Free Studio and Pro access</span></button>
            <button onClick={() => openMicTest(view)}>Microphone test <span>Check your device before an interview</span></button>
            <button onClick={() => { setAccountTab(authSession ? "plans" : "signin"); setAccountOpen(true); }}>{authSession ? "My account" : "Sign in / Register"}<span>Manage your account and invitations</span></button>
          </nav>
        )}
      </header>

      {PREVIEW && (
        <div className="preview-banner" role="note">
          <b>Preview build.</b> Resume reading, privacy masking, the simulated interviewer and the answer fact-checker run for real. The preview frame blocks the
          microphone, so the Mic Test and Live mode here can only show that state, and Live mode accepts typed questions. The AI isn't connected, so demo answers are <b>illustrative examples</b> and setup steps show a labelled sample. Deploy with a Gemini key for real AI answers. Live listening separately requires a supported browser, HTTPS and microphone permission.
        </div>
      )}

      {stepIndex >= 0 && <Stepper current={stepIndex} />}

      <div className={`page${view === "academy" || view === "landing" || view === "tools" || view === "plans" || view === "coach" || view === "goals" || view === "journey" ? " page-wide" : ""}`} key={view} id="main-content" tabIndex={-1}>
      <Suspense fallback={viewLoading}>
      {(view === "landing" || view === "plans" || view === "tools") && <ScrollRail watch={view} />}
      {view === "plans" && <PlansPage onBack={() => setView(plansBack)} onChoose={(planId) => { if (planId === "free") { openAcademy("plans"); return; } setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }} />}
      {view === "tools" && (
        <Suspense fallback={<p className="faint" role="status" style={{ padding: "48px 0", textAlign: "center" }}>Opening your career tools…</p>}>
          <CareerTools
            session={authSession}
            initialTool={initialTool}
            onBack={() => setView(toolsBack)}
            onOpenTrack={(trackId) => openAcademy("tools", trackId)}
            onUpgrade={() => openPlans("tools")}
            onMicTest={() => openMicTest("tools")}
            onDemo={() => setView("demo")}
            onJourney={() => openJourney("tools")}
          />
        </Suspense>
      )}
      {view === "landing" && <Landing onGoals={() => openGoals("landing")} onCoach={(tab) => openCoach("landing", tab)} onDemo={() => setView("demo")} onMicTest={() => openMicTest("landing")} onAcademy={() => openAcademy("landing")} onTools={(tool) => openTools("landing", tool)} onAccount={() => { setAccountTab("signin"); setAccountOpen(true); }} onPlans={() => openPlans("landing")} onLegal={(doc) => openLegal("landing", doc)} />}
      {view === "legal" && <LegalPage doc={legalDoc} onDoc={(doc) => openLegal("legal", doc)} onBack={() => setView(legalBack)} />}

      {view === "mictest" && (
        <MicTest
          profile={profile ?? DEMO_PROFILE}
          sample={!profile}
          personName={profile ? undefined : DEMO_PERSON}
          language={draft.language}
          voiceConsent={voiceConsent}
          onVoiceConsent={() => setVoiceConsent(true)}
          onBack={() => setView(micTestBack)}
          onLive={() => setView(profile ? "live" : "demo-live")}
          onUpgrade={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
        />
      )}

      {view === "demo" && (
        <DemoInterview
          profile={DEMO_PROFILE}
          questions={sampleQuestions}
          sample
          personName={DEMO_PERSON}
          language={draft.language}
          onSetup={() => setView("resume")}
          onLive={() => setView("demo-live")}
          onExit={() => setView("landing")}
          freeQuestions={FREE_RESUME_QUESTIONS}
          onResumeStart={(p, resume, name) => {
            // The quick start reads the resume on this device; the same profile then powers practice and the live copilot.
            abortAll();
            setDraft((d) => ({ ...d, resume, name: name || d.name }));
            setProfile(p);
            profileRef.current = p;
            setAnalysis(idle());
            setBehavioral(idle());
            setRole(idle());
            setLocalPrep(true);
            setQuestionSeed((n) => n + 1);
            setView("resume-demo");
          }}
        />
      )}

      {view === "resume-demo" && profile && (
        <DemoInterview
          key={questionSeed}
          profile={profile}
          questions={ownQuestions}
          sample={false}
          personName="You"
          language={draft.language}
          limit={proAccess === "active" ? undefined : FREE_RESUME_QUESTIONS}
          onUpgrade={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
          onNewQuestions={() => setQuestionSeed((n) => n + 1)}
          onEditProfile={() => setView("profile")}
          onSetup={() => setView("resume")}
          onLive={() => setView("live")}
          onExit={() => setView("demo")}
        />
      )}

      {view === "demo-live" && (
        <LiveCopilot
          profile={DEMO_PROFILE}
          sample
          personName={DEMO_PERSON}
          language={draft.language}
          onLanguage={(l) => update({ language: l })}
          onExit={() => setView("demo")}
          onSetup={() => setView("resume")}
          onMicTest={() => openMicTest("demo-live")}
          voiceConsent={voiceConsent}
          onVoiceConsent={() => setVoiceConsent(true)}
        />
      )}

      {view === "resume" && (
        <ResumeStep
          resume={draft.resume}
          onChange={(resume, guessed) => setDraft((d) => ({ ...d, resume, name: guessed !== undefined && !d.name ? guessed : d.name }))}
          onBack={() => setView("landing")}
          onNext={() => setView("role")}
        />
      )}

      {view === "role" && <RoleStep draft={draft} update={update} onBack={() => setView("resume")} onNext={() => setView("review")} />}

      {view === "review" && (
        <>
          {extractError && <Notice kind="error">{extractError}</Notice>}
          <ReviewStep draft={draft} update={update} materials={materials} counts={counts} onBack={() => setView("role")} onAnalyze={runExtract} />
        </>
      )}

      {view === "extracting" && (
        <Working
          title="Reading your background"
          subtitle="Organising your experience and the job requirements."
          items={[
            { label: "Resume text extracted", state: "done" },
            { label: "Personal identifiers masked", state: "done" },
            { label: "Building your profile", state: "active" },
            { label: materials.jobText.trim() ? "Mapping the job requirements" : "No job posting: using your background", state: "active" },
          ]}
        />
      )}

      {view === "profile" && profile && (
        <ProfileEditor
          profile={profile}
          onChange={(p) => {
            setProfile(p);
            profileRef.current = p;
          }}
          onBack={() => setView("review")}
          onContinue={() => setView("hub")}
        />
      )}

      {view === "hub" && profile && (
        <Hub
          profile={profile}
          onLive={() => setView("live")}
          onPractice={() => setView("practice")}
          onPrep={openPrep}
          onEdit={() => setView("profile")}
          onMicTest={() => openMicTest("hub")}
          onAcademy={() => openAcademy("hub")}
        />
      )}

      {view === "live" && profile && (
        <ProFeatureGate
          session={authSession}
          feature="Your custom-profile live interview copilot"
          onUpgrade={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
          onTryDemo={() => setView("demo")}
        >
          <LiveCopilot
            profile={profile}
            sample={false}
            language={draft.language}
            onLanguage={(l) => update({ language: l })}
            onExit={() => setView("hub")}
            onMicTest={() => openMicTest("live")}
            voiceConsent={voiceConsent}
            onVoiceConsent={() => setVoiceConsent(true)}
          />
        </ProFeatureGate>
      )}

      {view === "practice" && profile && (
        <ProFeatureGate
          session={authSession}
          feature="Your personalised interview practice gym"
          onUpgrade={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
          onTryDemo={() => setView("demo")}
        >
          <DemoInterview
            key={questionSeed}
            profile={profile}
            questions={ownQuestions}
            onNewQuestions={() => setQuestionSeed((n) => n + 1)}
            onEditProfile={() => setView("profile")}
            sample={false}
            personName="You"
            language={draft.language}
            onLive={() => setView("live")}
            onExit={() => setView("hub")}
          />
        </ProFeatureGate>
      )}

      {view === "coach" && (
        <Suspense fallback={<p className="faint" role="status" style={{ padding: "48px 0", textAlign: "center" }}>Opening the interview coach…</p>}>
          <InterviewCoach
            key={`${coachTab}-${coachGoalId ?? ""}`}
            session={authSession}
            initialTab={coachTab}
            goalId={coachGoalId}
            onGoals={() => openGoals("coach", coachGoalId)}
            onBack={() => setView(coachBack === "coach" ? "landing" : coachBack)}
            onAccount={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
            onResumeSetup={() => setView("resume")}
          />
        </Suspense>
      )}

      {view === "goals" && (
        <GoalWorkspace
          key={openGoalId ?? "all"}
          initialGoalId={openGoalId}
          onBack={() => setView(goalsBack === "goals" ? "landing" : goalsBack)}
          onPractise={(goalId) => openCoach("goals", "practice", goalId)}
          onInterviewSetup={openGoalInSetup}
          onOpenTrack={(trackId) => openAcademy("goals", trackId)}
          onTools={(tool) => openTools("goals", tool)}
        />
      )}

      {view === "journey" && (
        <CareerJourney
          session={authSession}
          onBack={() => setView(journeyBack === "journey" ? "landing" : journeyBack)}
          onAcademy={(trackId) => openAcademy("journey", trackId)}
          onTools={(tool) => openTools("journey", tool)}
          onCoach={(tab) => openCoach("journey", tab)}
          onGoals={(goalId) => openGoals("journey", goalId)}
        />
      )}

      {view === "setup-check" && (
        <main className="setup-check-page">
          <button className="btn btn-ghost" onClick={() => setView("landing")}>Back to the site</button>
          <SetupCheck />
        </main>
      )}

      {view === "notfound" && <NotFound onHome={() => setView("landing")} onAcademy={() => openAcademy("landing")} onPlans={() => openPlans("landing")} />}

      {view === "admin" && (
        <Suspense fallback={<p className="faint" role="status" style={{ padding: "48px 0", textAlign: "center" }}>Opening payments…</p>}>
          <AdminPayments session={authSession} onSignIn={() => { setAccountTab("signin"); setAccountOpen(true); }} />
        </Suspense>
      )}

      {view === "academy" && (
        <Suspense fallback={<p className="faint" role="status" style={{ padding: "48px 0", textAlign: "center" }}>Opening the VA Academy…</p>}>
          <Academy
            key={academyTrack ?? "catalog"}
            initialTrackId={academyTrack}
            onTools={(tool) => openTools("academy", tool as ToolId | undefined)}
            onBack={() => setView(academyBack)}
            onUpgrade={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
            session={authSession}
          />
        </Suspense>
      )}

      {view === "prep" && profile && (
        <ProFeatureGate
          session={authSession}
          feature="Your personalised interview preparation and STAR answer pack"
          onUpgrade={() => { setAccountTab(authSession ? "plans" : "register"); setAccountOpen(true); }}
          onTryDemo={() => setView("demo")}
          onAccessGranted={() => {
            if (analysis.status === "idle" && role.status === "idle" && behavioral.status === "idle") runPrep(draft.language);
          }}
        >
          <Results
            profile={profile}
            analysis={analysis}
            behavioral={behavioral}
            role={role}
            language={prepLanguage}
            onLanguage={(l) => {
              update({ language: l });
              runPrep(l);
            }}
            onRetry={(stage) => runStage(stage, prepLanguage)}
            onEditProfile={() => setView("profile")}
            onRestart={restart}
            onBack={() => setView("hub")}
            localMode={localPrep}
          />
        </ProFeatureGate>
      )}
      </Suspense>
      </div>
      {accountOpen && (
        <Suspense fallback={null}>
          <AccountCenter session={authSession} onSessionChange={setAuthSession} onClose={() => { setAccountOpen(false); setAccountNotice(null); }} initialTab={accountTab} initialNotice={accountNotice} onComparePlans={() => setView("plans")} onAdmin={() => setView("admin")} />
        </Suspense>
      )}
    </div>
  );
}
