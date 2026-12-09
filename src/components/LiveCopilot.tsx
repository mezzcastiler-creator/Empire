import { useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGE_LABELS, type ExtractResult, type Language } from "../../shared/types";
import { QuestionDetector, type DetectedQuestion } from "../live/questionDetect";
import { sameQuestion } from "../live/dedupe";
import { RECOGNITION_LANGS, SpeechListener, detectSupport, type MicState } from "../live/speech";
import { useSuggestions } from "../live/useSuggestions";
import { DEMO_QUESTIONS } from "../live/demo";
import { getStatus } from "../lib/api";
import { SuggestionCard } from "./SuggestionCard";
import { Orb, type OrbState } from "./Orb";
import { Waveform } from "./Waveform";
import { VoiceConsent } from "./VoiceConsent";
import { Icon, Notice } from "./ui";

interface Props {
  profile: ExtractResult;
  sample: boolean;
  personName?: string;
  language: Language;
  onLanguage: (l: Language) => void;
  onExit: () => void;
  onSetup?: () => void;
  onMicTest: () => void;
  voiceConsent: boolean;
  onVoiceConsent: () => void;
}

interface Line {
  id: string;
  text: string;
  kind: "speech" | "question" | "mine";
}

interface Pending extends DetectedQuestion {
  id: string;
}

type Mode = "confirm" | "auto";
type Turn = "interviewer" | "me";

const PAUSE_MS = 1600;
const normaliseQuestion = (value: string) => value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

const STATE_LABEL: Record<MicState, string> = {
  idle: "Microphone off",
  requesting: "Waiting for permission…",
  listening: "Listening",
  paused: "Paused",
  denied: "Microphone blocked",
  unsupported: "Live listening unavailable",
  error: "Microphone stopped",
};

export function LiveCopilot({ profile, sample, personName, language, onLanguage, onExit, onSetup, onMicTest, voiceConsent, onVoiceConsent }: Props) {
  const support = useMemo(detectSupport, []);
  const [mic, setMic] = useState<MicState>(support.speech ? "idle" : "unsupported");
  const [micMsg, setMicMsg] = useState<string | undefined>(support.reason);
  const [lines, setLines] = useState<Line[]>([]);
  const [interim, setInterim] = useState("");
  const [mode, setMode] = useState<Mode>("confirm");
  const [turn, setTurn] = useState<Turn>("interviewer");
  const [pending, setPending] = useState<Pending[]>([]);
  const [askConsent, setAskConsent] = useState(false);
  const [recLang, setRecLang] = useState("en-US");
  const [manual, setManual] = useState("");
  const [aiTier, setAiTier] = useState<"loading" | "free" | "paid" | "unknown">("loading");
  const { items, ask, regenerate, clear: clearAnswers } = useSuggestions(profile, language, sample, aiTier);
  // Session + workspace state (presentation only; the listening logic below is unchanged).
  const [sessionStart, setSessionStart] = useState<number | null>(null);
  const [sessionEnd, setSessionEnd] = useState<number | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [now, setNow] = useState(Date.now());
  const [justAnswered, setJustAnswered] = useState(false);
  const speakTimer = useRef<number | undefined>(undefined);
  const markSpeech = () => {
    setSpeaking(true);
    window.clearTimeout(speakTimer.current);
    speakTimer.current = window.setTimeout(() => setSpeaking(false), 900);
  };

  useEffect(() => {
    getStatus().then((status) => setAiTier(status?.aiConfigured ? status.tier : "unknown"));
  }, []);

  const detector = useRef(new QuestionDetector());
  const pauseTimer = useRef<number | undefined>(undefined);
  const listener = useRef<SpeechListener | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const turnRef = useRef(turn);
  turnRef.current = turn;
  const linesRef = useRef<Line[]>([]);
  linesRef.current = lines;
  const pendingRef = useRef<Pending[]>([]);
  pendingRef.current = pending;
  const askRef = useRef(ask);
  askRef.current = ask;
  const bodyRef = useRef<HTMLDivElement>(null);

  const context = () =>
    linesRef.current
      .filter((l) => l.kind !== "mine")
      .map((l) => l.text)
      .join(" ")
      .slice(-300);

  function illustrativeFor(question: string) {
    if (!sample) return undefined;
    const target = normaliseQuestion(question);
    return DEMO_QUESTIONS.find((item) => normaliseQuestion(item.question) === target)?.illustrative;
  }

  function onDetected(q: DetectedQuestion) {
    const illustrative = illustrativeFor(q.text);
    setLines((ls) => {
      const lastQ = ls.map((l) => l.kind === "question").lastIndexOf(true);
      const keep = ls.slice(0, lastQ + 1).concat(ls.slice(lastQ + 1).filter((l) => l.kind === "mine"));
      return [...keep, { id: crypto.randomUUID(), text: q.text, kind: "question" }];
    });
    // Auto mode answers only confident detections. Everything else waits for a tap.
    if (modeRef.current === "auto" && q.level === "likely") {
      askRef.current(q.text, { context: context(), illustrative });
      return;
    }
    if (pendingRef.current.some((p) => sameQuestion(p.text, q.text))) return;
    setPending((ps) => [{ ...q, id: crypto.randomUUID() }, ...ps].slice(0, 4));
  }

  useEffect(() => {
    const l = new SpeechListener(
      {
        onInterim: (t) => {
          setInterim(t);
          if (t) markSpeech();
        },
        onFinal: (text) => {
          markSpeech();
          if (turnRef.current === "me") {
            // The user marked this as their own speech: show it, never treat it as a question.
            setLines((ls) => [...ls, { id: crypto.randomUUID(), text, kind: "mine" as const }].slice(-200));
            return;
          }
          setLines((ls) => [...ls, { id: crypto.randomUUID(), text, kind: "speech" as const }].slice(-200));
          const q = detector.current.push(text);
          if (q) onDetected(q);
        },
        onActivity: () => {
          window.clearTimeout(pauseTimer.current);
          pauseTimer.current = window.setTimeout(() => {
            if (turnRef.current === "me") return;
            const q = detector.current.flush();
            if (q) onDetected(q);
          }, PAUSE_MS);
        },
        onState: (s, m) => {
          setMic(s);
          setMicMsg(m);
          if (s === "listening") {
            setUserPaused(false);
            setSessionStart((t) => t ?? Date.now());
            setSessionEnd(null);
          }
          if (s !== "listening" && s !== "requesting") {
            window.clearTimeout(pauseTimer.current);
            const q = turnRef.current === "interviewer" ? detector.current.flush() : null;
            if (q) onDetected(q);
          }
        },
      },
      recLang,
    );
    listener.current = l;
    return () => {
      window.clearTimeout(pauseTimer.current);
      l.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [lines, interim]);

  useEffect(() => {
    const perms = (navigator as Navigator & { permissions?: Permissions }).permissions;
    perms
      ?.query({ name: "microphone" as PermissionName })
      .then((st) => {
        if (st.state === "denied" && support.speech) {
          setMic("denied");
          setMicMsg("Microphone access is blocked for this site. Allow it in the browser's site settings (lock icon by the address bar), then tap Start listening.");
        }
      })
      .catch(() => {});
  }, [support.speech]);

  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
      window.clearTimeout(speakTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!sessionStart || sessionEnd) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [sessionStart, sessionEnd]);

  const latestStatus = items[0]?.status;
  const latestId = items[0]?.id;
  useEffect(() => {
    if (latestStatus !== "done") return;
    setJustAnswered(true);
    const t = window.setTimeout(() => setJustAnswered(false), 4000);
    return () => window.clearTimeout(t);
  }, [latestStatus, latestId]);

  const listening = mic === "listening" || mic === "requesting";
  const effectiveMic: MicState = userPaused && mic === "idle" ? "paused" : mic;
  const elapsed = sessionStart ? Math.max(0, Math.floor(((sessionEnd ?? now) - sessionStart) / 1000)) : 0;
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const orbState: OrbState = latestStatus === "loading" ? "processing" : justAnswered ? "answering" : mic === "listening" ? "listening" : "idle";
  const connection = !online
    ? { cls: "bad", text: "Offline" }
    : aiTier === "loading"
      ? { cls: "", text: "Checking AI…" }
      : aiTier === "paid"
        ? { cls: "ok", text: "Online · paid AI configured" }
        : aiTier === "free"
          ? { cls: "ok", text: "Online · free practice coach" }
          : { cls: "warn", text: "Online · local coach available" };
  const listeningPill =
    mic === "listening"
      ? turn === "me"
        ? { cls: "warn", text: "Ignoring your words" }
        : { cls: "live", text: "Listening for questions" }
      : effectiveMic === "paused"
        ? { cls: "warn", text: "Paused" }
        : { cls: "", text: sessionEnd ? "Session ended" : "Not listening" };

  function start() {
    if (!voiceConsent) {
      setAskConsent(true);
      return;
    }
    if (sessionEnd) {
      // A new session after Stop starts the timer from zero.
      setSessionStart(null);
      setSessionEnd(null);
    }
    listener.current?.start();
  }
  function stop() {
    setUserPaused(false);
    listener.current?.stop();
    setSessionEnd((e) => e ?? (sessionStart ? Date.now() : null));
  }
  function pause() {
    setUserPaused(true);
    listener.current?.stop();
  }
  function switchTurn(t: Turn) {
    if (t === "me") {
      // Close out whatever the interviewer said before handing over.
      window.clearTimeout(pauseTimer.current);
      const q = detector.current.flush();
      if (q) onDetected(q);
    }
    setTurn(t);
  }
  function clearTranscript() {
    setLines([]);
    setInterim("");
    setPending([]);
    detector.current.reset();
  }
  function answerPending(p: Pending, text: string) {
    setPending((ps) => ps.filter((x) => x.id !== p.id));
    ask(text, { context: context(), illustrative: illustrativeFor(text) });
  }
  function submitManual() {
    const q = manual.trim();
    if (q.length < 3) return;
    setLines((ls) => [...ls, { id: crypto.randomUUID(), text: q, kind: "question" }]);
    ask(q, { context: context(), illustrative: illustrativeFor(q) });
    setManual("");
  }

  const latest = items[0];
  const earlier = items.slice(1);
  const current = pending[0];

  return (
    <main className="workspace">
      <div className="ws-top" role="region" aria-label="Interview session">
        <div className="ws-row">
          <div className="ws-timer" aria-label={`Session time ${clock}`}>
            {clock}
            <small>{sessionStart ? (sessionEnd ? "Session ended" : "Session") : "Not started"}</small>
          </div>
          {support.speech && (
            <div className="ws-controls">
              {listening ? (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={pause} aria-label="Pause listening">
                    Pause
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={stop}>
                    <Icon name="stop" size={15} /> Stop
                  </button>
                </>
              ) : effectiveMic === "paused" ? (
                <>
                  <button className="btn btn-primary btn-sm" onClick={start}>
                    <Icon name="mic" size={16} /> Resume listening
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={stop} aria-label="Stop session">
                    <Icon name="stop" size={15} />
                  </button>
                </>
              ) : (
                <button className="btn btn-primary btn-sm" onClick={start}>
                  <Icon name="mic" size={16} /> Start listening
                </button>
              )}
            </div>
          )}
        </div>
        <div className="ws-pills">
          <span className={`micstate pill ${effectiveMic} ${mic === "listening" ? "live" : mic === "denied" || mic === "error" ? "bad" : ""}`} aria-live="polite">
            <i /> {STATE_LABEL[effectiveMic]}
          </span>
          <span className={`pill ${listeningPill.cls}`}>
            <i /> {listeningPill.text}
          </span>
          <span className={`pill ${connection.cls}`}>
            <i /> {connection.text}
          </span>
        </div>
      </div>

      {aiTier !== "paid" && (
        <Notice kind="info">Free practice mode is ready. Your custom question is answered by InterviewMate's local practice coach using the profile you reviewed; your resume and question are not sent to Gemini. These are guided drafts, not live generative-AI answers. The site owner can enable Pro AI later.</Notice>
      )}
      <section className="mic-quick-guide" aria-label="Before you start listening">
        <b>Before you start listening</b>
        <ol>
          <li>Allow microphone access. Start with confirmation mode; turn on auto-answer only after testing question detection.</li>
          <li>Set <b>Who's speaking now?</b> to Interviewer while the client is talking; switch to I'm answering when you speak.</li>
          <li>On one Android phone, this page cannot capture another app's internal Zoom/Meet audio. Use a second device on speaker, or type the question below.</li>
        </ol>
      </section>
      <section className="live-mode-card" aria-label="Automatic answer settings">
        <label className="switch">
          <span><b>Auto-generate answers for clear questions</b><span className="micsub">{mode === "auto" ? "ON · High-confidence questions generate immediately. Incomplete or uncertain speech still waits for your confirmation." : "OFF · Review each detected question and tap Answer this."}</span></span>
          <input type="checkbox" checked={mode === "auto"} onChange={(event) => setMode(event.target.checked ? "auto" : "confirm")} aria-label="Auto-generate answers for clear questions" />
        </label>
      </section>

      <header style={{ marginTop: 18 }}>
        <p className="eyebrow" style={{ marginBottom: 4 }}>Live Interview Copilot</p>
        <p className="muted" style={{ margin: 0, fontSize: 15 }}>
          Answering as {sample ? <><b>{personName}</b> <span className="badge sample">Sample profile</span></> : <b>you</b>}
          {profile.job.title !== "Not stated" ? <> for <b>{profile.job.title}</b></> : null}.{" "}
          <button className="btn btn-text btn-sm" style={{ padding: 0, minHeight: 0 }} onClick={() => { stop(); onMicTest(); }}>
            Test your microphone first
          </button>
        </p>
      </header>

      {askConsent && !voiceConsent && (
        <VoiceConsent
          onAccept={() => {
            onVoiceConsent();
            setAskConsent(false);
            listener.current?.start();
          }}
          onCancel={() => setAskConsent(false)}
        />
      )}

      {micMsg && mic !== "listening" && <Notice kind={mic === "unsupported" || mic === "paused" ? "info" : "error"}>{micMsg}</Notice>}

      <section className="ws-stage" aria-label="Listening status">
        <Orb state={orbState} size="sm" calm />
        <div>
          <Waveform active={mic === "listening" && turn === "interviewer"} speaking={speaking} />
          <p className="stage-caption">
            {mic === "listening"
              ? turn === "me"
                ? "Your turn: your words aren't treated as questions"
                : speaking
                  ? "Hearing speech…"
                  : "Listening for the interviewer's next question"
              : latestStatus === "loading"
                ? "Preparing an answer…"
                : "Speech activity appears here while listening"}
          </p>
        </div>
      </section>

      <div className="live-grid">
        {current ? (
          <section className="ws-question" aria-label="Detected questions waiting for confirmation">
            {pending.map((p) => (
              <PendingCard key={p.id} p={p} onAnswer={(t) => answerPending(p, t)} onDismiss={() => setPending((ps) => ps.filter((x) => x.id !== p.id))} />
            ))}
          </section>
        ) : interim && turn === "interviewer" ? (
          <section className="ws-question card" style={{ padding: "14px 16px" }} aria-label="Hearing">
            <p className="label" style={{ margin: 0 }}>Hearing</p>
            <p className="q-big" style={{ color: "var(--ink-2)" }}>{interim}…</p>
          </section>
        ) : null}

        <section aria-label="Suggested answers">
          {latest ? (
            <SuggestionCard key={latest.id} item={latest} latest hero onRegenerate={(style) => regenerate(latest.id, style)} />
          ) : (
            <div className="card" style={{ textAlign: "center", padding: "26px 20px" }}>
              <p className="label" style={{ marginBottom: 6 }}>Suggested answer</p>
              <p className="muted" style={{ margin: 0 }}>
                {support.speech ? "Start listening, or type a question below. Your answer will appear here in large text." : "Type a question below. Your answer will appear here in large text."}
              </p>
            </div>
          )}
          {earlier.length > 0 && (
            <details className="earlier">
              <summary>
                Earlier answers ({earlier.length}) <Icon name="chev" />
              </summary>
              {earlier.map((it) => (
                <SuggestionCard key={it.id} item={it} onRegenerate={(style) => regenerate(it.id, style)} />
              ))}
            </details>
          )}
          {items.length > 0 && (
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
              <button className="btn btn-text btn-sm" onClick={clearAnswers}>
                Clear answers
              </button>
            </div>
          )}
        </section>

        <section className="card" style={{ padding: 18 }} aria-label="Who is speaking">
          <span className="field-label">Who's speaking now?</span>
          <div className="turns" role="group" aria-label="Speaking turn">
            <button aria-pressed={turn === "interviewer"} onClick={() => switchTurn("interviewer")}>
              Interviewer
              <span>Listen for questions</span>
            </button>
            <button aria-pressed={turn === "me"} onClick={() => switchTurn("me")}>
              I'm answering
              <span>Ignore my words</span>
            </button>
          </div>
        </section>

        <section className="manual" aria-label="Type a question">
          <span className="field-label" style={{ marginBottom: 0 }}>
            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              <Icon name="keyboard" size={18} /> Type or paste a question
            </span>
          </span>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              submitManual();
            }}
          >
            <input className="input" value={manual} maxLength={600} placeholder="Type a question" enterKeyHint="send" onChange={(e) => setManual(e.target.value)} aria-label="Interview question" />
            <button className="btn btn-primary" type="submit" disabled={manual.trim().length < 3}>
              Answer
            </button>
          </form>
        </section>

        <section className="transcript" aria-label="Live transcript">
          <div className="transcript-head">
            <strong>
              Live transcript <span className="source-tag actual">Actual recognition</span>
            </strong>
            <button className="btn btn-text btn-sm" onClick={clearTranscript} disabled={lines.length === 0 && !interim}>
              <Icon name="trash" size={15} /> Clear transcript
            </button>
          </div>
          <div className="transcript-body" ref={bodyRef}>
            {lines.length === 0 && !interim && (
              <p className="empty">{support.speech ? "Tap Start listening. Recognised speech will appear here." : "Type a question above to get a suggested answer."}</p>
            )}
            {lines.map((l) => (
              <div key={l.id} className={`tline ${l.kind === "question" ? "isq" : l.kind === "mine" ? "mine" : ""}`}>
                <span>{l.text}</span>
                {l.kind !== "mine" && (
                  <button className="btn btn-text" onClick={() => ask(l.text, { context: context(), illustrative: illustrativeFor(l.text) })}>
                    {l.kind === "question" ? "Answer" : "Answer this"}
                  </button>
                )}
              </div>
            ))}
            {interim && <p className="interim">{interim}…</p>}
          </div>
        </section>

        <section className="card" style={{ padding: 18 }} aria-label="Listening settings">
          <div style={{ display: "grid", gap: 14 }}>
            <div className="exp-grid">
              <label className="field" style={{ margin: 0 }}>
                <span className="field-label">Interviewer's language</span>
                <select
                  className="select"
                  value={recLang}
                  disabled={!support.speech}
                  onChange={(e) => {
                    setRecLang(e.target.value);
                    listener.current?.setLang(e.target.value);
                  }}
                >
                  {RECOGNITION_LANGS.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field" style={{ margin: 0 }}>
                <span className="field-label">Answer language</span>
                <select className="select" value={language} onChange={(e) => onLanguage(e.target.value as Language)}>
                  {(Object.keys(LANGUAGE_LABELS) as Language[]).map((l) => (
                    <option key={l} value={l}>
                      {LANGUAGE_LABELS[l]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        </section>

        <details className="card-quiet" open={lines.length === 0 && items.length === 0 && !askConsent}>
          <summary style={{ cursor: "pointer", listStyle: "none", fontWeight: 700, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            How listening works <Icon name="chev" />
          </summary>
          <ul className="bullets" style={{ marginTop: 10 }}>
            <li>It hears only what <b>this device's microphone</b> picks up. A website can't read Zoom's or any other app's internal audio.</li>
            <li>
              <b>It can't tell voices apart.</b> Your own answers are transcribed too. Tap <b>I'm answering</b> while you speak so your words aren't treated as questions, and keep{" "}
              <b>Confirm before answering</b> on.
            </li>
            <li>
              <b>Zoom on the same Android phone usually won't work:</b> the call holds the microphone, and listening pauses when you switch apps. Join the interview on a laptop or
              second device and keep this phone nearby, or test with a call on speakerphone.
            </li>
            <li>The waveform reacts to recognised speech, not raw volume. Nothing is stored; check flagged items before you say them.</li>
          </ul>
        </details>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 26 }}>
        <button className="btn btn-text" onClick={() => { stop(); onExit(); }}>
          ← Back
        </button>
        {sample && onSetup && (
          <button className="btn btn-ghost btn-sm" onClick={() => { stop(); onSetup(); }}>
            Use my own resume
          </button>
        )}
      </div>
    </main>
  );
}

function PendingCard({ p, onAnswer, onDismiss }: { p: Pending; onAnswer: (text: string) => void; onDismiss: () => void }) {
  const [text, setText] = useState(p.text);
  return (
    <article className="pending fade-in" aria-label="Detected question">
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <span className="label" style={{ margin: 0 }}>Detected question</span>
        <span className={`conf ${p.level} conf-meter`} title={`Confidence ${Math.round(p.score * 100)}%`}>
          <span className="bars" aria-hidden="true"><b /><b /><b /></span>
          {p.level === "likely" ? "Likely question" : "Uncertain"}
        </span>
      </div>
      <textarea className="textarea q-edit" style={{ minHeight: 70, marginTop: 10 }} value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit detected question" />
      {p.level === "uncertain" && p.reasons.length > 0 && <p className="why-uncertain" style={{ marginTop: 8 }}>Uncertain because it {p.reasons.join(", ")}.</p>}
      <div className="pending-actions" style={{ marginTop: 10 }}>
        <button className="btn btn-primary btn-sm" onClick={() => onAnswer(text.trim() || p.text)}>
          Answer this
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onDismiss}>
          Not a question
        </button>
      </div>
    </article>
  );
}
