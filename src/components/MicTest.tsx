import { useEffect, useMemo, useRef, useState } from "react";
import type { ExtractResult, Language } from "../../shared/types";
import { getStatus, PREVIEW } from "../lib/api";
import { authConfigured, readSession } from "../lib/auth";
import { scoreQuestion, type QuestionScore } from "../live/questionDetect";
import { SpeechListener, detectSupport, speechProvider, type MicState } from "../live/speech";
import { useSuggestions } from "../live/useSuggestions";
import { DEMO_QUESTIONS } from "../live/demo";
import { SuggestionCard } from "./SuggestionCard";
import { VoiceConsent } from "./VoiceConsent";
import { Icon, Notice } from "./ui";

interface Props {
  profile: ExtractResult;
  sample: boolean;
  personName?: string;
  language: Language;
  voiceConsent: boolean;
  onVoiceConsent: () => void;
  onBack: () => void;
  onLive: () => void;
  onUpgrade: () => void;
}

type Check = "pass" | "fail" | "warn" | "pending";
type Phase = "idle" | "sentence" | "question";

const TEST_SENTENCE = "I'm ready for my interview today.";
const SAMPLE_QUESTIONS = DEMO_QUESTIONS.slice(0, 3).map((item) => item.question);
const normaliseQuestion = (value: string) => value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const NO_SPEECH_MS = 9000;

function overlap(a: string, b: string): number {
  const w = (t: string) => t.toLowerCase().replace(/[^a-z'\s]/g, " ").split(/\s+/).filter(Boolean);
  const target = new Set(w(b));
  const heard = w(a);
  return target.size ? Math.round((heard.filter((x) => target.has(x)).length / target.size) * 100) : 0;
}

function Row({ state, title, detail, tag }: { state: Check; title: string; detail: string; tag?: string }) {
  const icon = state === "pass" ? "check" : state === "fail" ? "x" : state === "warn" ? "alert" : "info";
  return (
    <div className="check-row">
      <span className={`status-ic ${state}`}>
        <Icon name={icon} size={15} />
      </span>
      <div>
        <strong>{title}</strong>
        <span className="muted">{detail}</span>
      </div>
      {tag && <span className={`badge ${state === "pass" ? "ok" : state === "fail" ? "none" : "warn"}`}>{tag}</span>}
    </div>
  );
}


type SignalState = "idle" | "requesting" | "testing" | "heard" | "silent" | "error";

function MicInputSignalTest() {
  const [state, setState] = useState<SignalState>("idle");
  const [level, setLevel] = useState(0);
  const [message, setMessage] = useState("This checks whether sound reaches the phone's microphone. It is separate from speech-to-text.");
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const sawSound = useRef(false);

  function release() {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    const ctx = audioRef.current;
    audioRef.current = null;
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
  }

  useEffect(() => () => release(), []);

  async function start() {
    release();
    setLevel(0);
    sawSound.current = false;
    setState("requesting");
    setMessage("Waiting for microphone permission…");
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error("This browser cannot open the microphone here. Use the HTTPS site in Chrome and allow microphone access.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const context = new AudioContext();
      audioRef.current = context;
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      const startedAt = performance.now();
      setState("testing");
      setMessage("Speak normally for 6 seconds. Watch the meter move when the microphone receives your voice.");
      const tick = () => {
        analyser.getByteTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) {
          const value = (sample - 128) / 128;
          sum += value * value;
        }
        const rms = Math.sqrt(sum / samples.length);
        setLevel(Math.min(100, Math.round(rms * 650)));
        if (rms > 0.005) sawSound.current = true;
        if (performance.now() - startedAt >= 6000) {
          release();
          setLevel(sawSound.current ? Math.max(12, Math.min(100, Math.round(rms * 650))) : 0);
          setState(sawSound.current ? "heard" : "silent");
          setMessage(sawSound.current
            ? "Microphone input detected. The phone is receiving sound. Next, run the separate speech-recognition test."
            : "The microphone permission opened, but no sound level was detected. Check mute, input selection, and whether another app is holding the microphone.");
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (error) {
      release();
      setState("error");
      setMessage(error instanceof Error ? error.message : "The microphone could not be opened.");
    }
  }

  function stop() {
    release();
    setLevel(0);
    setState("idle");
    setMessage("Microphone input test stopped. You can run it again.");
  }

  return <section className="card mic-signal-card" aria-label="Microphone hardware input test">
    <p className="label">Hardware check · independent from speech recognition</p>
    <h2 className="h3-size">Does your microphone actually receive sound?</h2>
    <p className="muted">Tap the test, then speak for six seconds. If this meter moves, your microphone works even if the browser's speech-to-text service is unavailable.</p>
    <div className="mic-signal-meter" role="meter" aria-label="Microphone sound level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
      <i style={{ transform: `scaleX(${level / 100})` }}/>
    </div>
    <div className="mic-signal-status">
      <b>{state === "requesting" ? "Requesting permission…" : state === "testing" ? "Listening to microphone input…" : state === "heard" ? "Sound detected" : state === "silent" ? "No sound detected" : state === "error" ? "Microphone unavailable" : "Ready to test"}</b>
      <span>{state === "testing" ? `${level}% input level` : state === "heard" ? "Hardware input passed" : state === "silent" || state === "error" ? "Check the instructions below" : "6-second test"}</span>
    </div>
    <p className="mic-signal-message" role="status">{message}</p>
    <div className="mic-signal-actions">
      {state === "testing" || state === "requesting"
        ? <button className="btn btn-danger btn-sm" onClick={stop}><Icon name="stop" size={15}/> Stop test</button>
        : <button className="btn btn-primary btn-sm" onClick={start}><Icon name="mic" size={15}/> {state === "idle" ? "Test microphone input" : "Test again"}</button>}
    </div>
  </section>;
}

export function MicTest({ profile, sample, personName, language, voiceConsent, onVoiceConsent, onBack, onLive, onUpgrade }: Props) {
  const support = useMemo(detectSupport, []);
  const provider = useMemo(speechProvider, []);
  const secure = typeof window !== "undefined" && window.isSecureContext;
  const [perm, setPerm] = useState<"granted" | "denied" | "prompt" | "unknown">("unknown");
  const [ai, setAi] = useState<"checking" | "ready" | "missing" | "unreachable" | "restricted">("checking");
  const [proStatus, setProStatus] = useState<"checking" | "active" | "free">(sample ? "active" : "checking");
  const [mic, setMic] = useState<MicState>(support.speech ? "idle" : "unsupported");
  const [micMsg, setMicMsg] = useState<string>();
  const [phase, setPhase] = useState<Phase>("idle");
  const [interim, setInterim] = useState("");
  const [heard, setHeard] = useState("");
  const [sentenceResult, setSentenceResult] = useState<"none" | "ok" | "silent" | "failed">("none");
  const [qHeard, setQHeard] = useState("");
  const [qScore, setQScore] = useState<QuestionScore | null>(null);
  const [qSource, setQSource] = useState<"actual" | "typed" | null>(null);
  const [askConsent, setAskConsent] = useState<Phase | null>(null);
  const suggestionTier = ai === "ready" ? "paid" : ai === "checking" ? "loading" : "free";
  const { items, ask, regenerate, clear } = useSuggestions(profile, language, sample, suggestionTier);

  const listener = useRef<SpeechListener | null>(null);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;
  const silenceTimer = useRef<number | undefined>(undefined);
  const doneTimer = useRef<number | undefined>(undefined);
  const gotSpeech = useRef(false);

  useEffect(() => {
    if (sample) { setProStatus("active"); return; }
    const session = readSession();
    if (!session) { setProStatus("free"); return; }
    let cancelled = false;
    setProStatus("checking");
    fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({})) as { status?: string };
        if (!response.ok) throw new Error("Membership could not be verified.");
        return data;
      })
      .then((data) => { if (!cancelled) setProStatus(data.status === "active" ? "active" : "free"); })
      .catch(() => { if (!cancelled) setProStatus("free"); });
    return () => { cancelled = true; };
  }, [sample]);

  useEffect(() => {
    let alive = true;
    getStatus().then(async (s) => {
      if (!alive) return;
      if (s === null) {
        setAi(PREVIEW ? "missing" : "unreachable");
      } else if (!s.aiConfigured || PREVIEW) {
        setAi("missing");
      } else if (s.tier !== "paid") {
        setAi("restricted");
      } else {
        const session = readSession();
        if (!authConfigured() || !session) {
          setAi("restricted");
        } else {
          try {
            const response = await fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } });
            const billing = await response.json().catch(() => ({})) as { status?: string };
            if (alive) setAi(response.ok && billing.status === "active" ? "ready" : "restricted");
          } catch {
            if (alive) setAi("restricted");
          }
        }
      }
    });
    const perms = (navigator as Navigator & { permissions?: Permissions }).permissions;
    perms
      ?.query({ name: "microphone" as PermissionName })
      .then((st) => {
        setPerm(st.state as "granted" | "denied" | "prompt");
        st.onchange = () => setPerm(st.state as "granted" | "denied" | "prompt");
      })
      .catch(() => setPerm("unknown"));
    return () => { alive = false; };
  }, [sample]);

  useEffect(() => {
    const l = new SpeechListener({
      onInterim: (t) => {
        setInterim(t);
        if (t) gotSpeech.current = true;
      },
      onActivity: () => {
        gotSpeech.current = true;
        window.clearTimeout(silenceTimer.current);
        window.clearTimeout(doneTimer.current);
        // Finish the test after a short pause once something was heard.
        doneTimer.current = window.setTimeout(() => l.stop(), 1800);
      },
      onFinal: (t) => {
        if (phaseRef.current === "sentence") setHeard((h) => `${h} ${t}`.trim());
        if (phaseRef.current === "question") setQHeard((h) => `${h} ${t}`.trim());
      },
      onState: (s, m) => {
        setMic(s);
        setMicMsg(m);
        if (s === "listening") setPerm("granted");
        if (s === "denied") setPerm("denied");
        if (s !== "listening" && s !== "requesting" && s !== "reconnecting") {
          window.clearTimeout(silenceTimer.current);
          window.clearTimeout(doneTimer.current);
          const p = phaseRef.current;
          if (p === "sentence") setSentenceResult(s === "idle" ? (gotSpeech.current ? "ok" : "silent") : "failed");
          setPhase("idle");
        }
      },
    });
    listener.current = l;
    return () => {
      window.clearTimeout(silenceTimer.current);
      window.clearTimeout(doneTimer.current);
      l.dispose();
    };
  }, []);

  // When a spoken question arrives, score it.
  useEffect(() => {
    if (qHeard && qSource === "actual") setQScore(scoreQuestion(qHeard.trim().endsWith("?") ? qHeard : qHeard));
  }, [qHeard, qSource]);

  function begin(p: Phase) {
    if (!voiceConsent) {
      setAskConsent(p);
      return;
    }
    gotSpeech.current = false;
    setInterim("");
    if (p === "sentence") {
      setHeard("");
      setSentenceResult("none");
    } else {
      setQHeard("");
      setQScore(null);
      setQSource("actual");
      clear();
    }
    setPhase(p);
    listener.current?.start();
    silenceTimer.current = window.setTimeout(() => {
      if (!gotSpeech.current) listener.current?.stop();
    }, NO_SPEECH_MS);
  }

  const listening = mic === "listening" || mic === "requesting" || mic === "reconnecting";
  const sentenceMatch = heard ? overlap(heard, TEST_SENTENCE) : 0;
  const currentQ = qSource === "typed" ? qHeard : qHeard.trim();

  const permDetail: Record<typeof perm, string> = {
    granted: "Allowed. That alone doesn't prove recognition works: run the test below.",
    denied: "Blocked. Allow the microphone in the browser's site settings (lock icon by the address bar).",
    prompt: "Not asked yet. Your browser will ask when you start the test.",
    unknown: "This browser doesn't report it in advance. You'll find out when you start the test.",
  };

  return (
    <main className="fade-in">
      <header className="step-head">
        <p className="eyebrow">Microphone Test Center</p>
        <h1>
          Check you're <em>ready</em> before the interview
        </h1>
        <p>Check microphone hardware first, then browser speech recognition, question detection, and answer generation as separate steps. If your interview is running in Zoom or Meet on this same phone, this page cannot capture that app's internal audio; use a second device on speaker or type the question.</p>
      </header>

      <section className="card" aria-label="Readiness checks">
        <h2 className="h3-size" style={{ fontSize: 21 }}>Readiness</h2>
        <Row state={support.speech ? "pass" : "fail"} title="Speech recognition" detail={support.speech ? `Supported in ${provider.browser}.` : support.reason ?? "Not supported."} tag={support.speech ? "Supported" : "Not supported"} />
        <Row state={secure ? "pass" : "fail"} title="Secure connection (HTTPS)" detail={secure ? "The page is secure, so the microphone can be used." : "The microphone needs an https:// address."} tag={secure ? "Secure" : "Not secure"} />
        <Row
          state={perm === "granted" ? "pass" : perm === "denied" ? "fail" : "pending"}
          title="Microphone permission"
          detail={permDetail[perm]}
          tag={perm === "granted" ? "Allowed" : perm === "denied" ? "Blocked" : perm === "prompt" ? "Not asked" : "Unknown"}
        />
        <Row
          state={sentenceResult === "ok" ? "pass" : sentenceResult === "silent" || sentenceResult === "failed" ? "fail" : "pending"}
          title="Browser speech-to-text service"
          detail={
            sentenceResult === "ok"
              ? "Your speech was turned into text (see step 1)."
              : sentenceResult === "silent"
                ? "No transcript came back from the browser speech service. Use the separate hardware meter above to check whether the microphone itself is receiving sound."
                : sentenceResult === "failed"
                  ? "The test stopped with an error."
                  : "Not tested yet. Only a real transcript proves this."
          }
          tag={sentenceResult === "ok" ? "Working" : sentenceResult === "none" ? "Untested" : "Not working"}
        />
        <Row
          state={ai === "ready" ? "pass" : ai === "checking" ? "pending" : "warn"}
          title="Optional Gemini generative AI"
          detail={
            ai === "ready"
              ? "Paid Gemini is configured. Pro members can use the optional generative answer enhancement."
              : ai === "checking"
                ? "Checking…"
                : ai === "missing"
                  ? PREVIEW
                    ? "Not connected in this preview. Deploy with a Gemini key to test the fictional demo."
                    : "The site owner hasn't added GEMINI_API_KEY yet."
                  : ai === "restricted"
                    ? "Paid Gemini is not enabled. Do not send real resumes or personal interview profiles through the unpaid tier. Pro members can still use the local profile-based answer coach without an AI API."
                    : "The optional Gemini service couldn't be reached. The local Pro answer coach does not depend on it."
          }
          tag={ai === "ready" ? "Configured" : ai === "checking" ? "Checking" : sample ? "Demo coach" : proStatus === "active" ? "Local Pro coach" : "Pro only"}
        />
      </section>

      <MicInputSignalTest />

      {askConsent && !voiceConsent && (
        <VoiceConsent
          onAccept={() => {
            onVoiceConsent();
            const p = askConsent;
            setAskConsent(null);
            // Consent is now in memory; start on the next tick so the latest props are used.
            setTimeout(() => {
              gotSpeech.current = false;
              setPhase(p);
              if (p === "question") {
                setQHeard("");
                setQScore(null);
                setQSource("actual");
              }
              listener.current?.start();
              silenceTimer.current = window.setTimeout(() => {
                if (!gotSpeech.current) listener.current?.stop();
              }, NO_SPEECH_MS);
            }, 0);
          }}
          onCancel={() => setAskConsent(null)}
        />
      )}

      {micMsg && (mic === "denied" || mic === "error" || mic === "unsupported") && <Notice kind="error">{micMsg}</Notice>}

      <section className="card" aria-label="Step 1: speak a test sentence">
        <p className="label">Step 1</p>
        <h2 className="h3-size">Say a test sentence</h2>
        <p className="muted" style={{ margin: "4px 0 14px" }}>
          Tap Start, then say: <b>"{TEST_SENTENCE}"</b>
        </p>
        <div className="heard" aria-live="polite">
          <span className="source-tag actual">Actual recognition</span>
          <div style={{ marginTop: 6 }}>
            {heard || (phase === "sentence" && interim) ? (
              <>
                {heard} {phase === "sentence" && interim && <span className="interim">{interim}…</span>}
              </>
            ) : (
              <span className="faint">{phase === "sentence" ? "Listening… speak now." : "Recognised words will appear here."}</span>
            )}
          </div>
        </div>
        {sentenceResult === "ok" && (
          <Notice kind="ok">
            <p>
              <b>Recognition works.</b> {sentenceMatch}% of the test sentence's words were recognised.
              {sentenceMatch < 60 ? " Try speaking closer to the phone, or in a quieter room." : ""}
            </p>
          </Notice>
        )}
        {sentenceResult === "silent" && (
          <Notice kind="error">
            <p>
              <b>The speech service returned no transcript</b> in {NO_SPEECH_MS / 1000} seconds. First run the separate microphone input meter above. If that meter moves, your hardware works and the browser's speech-recognition service or language setting is the issue. Close apps using the mic, select English (Philippines) or Filipino, and try again.
            </p>
          </Notice>
        )}
        <div style={{ marginTop: 14 }}>
          {phase === "sentence" && listening ? (
            <button className="btn btn-danger btn-sm" onClick={() => listener.current?.stop()}>
              <Icon name="stop" size={15} /> Stop
            </button>
          ) : (
            <button className="btn btn-primary btn-sm" disabled={!support.speech || listening} onClick={() => begin("sentence")}>
              <Icon name="mic" size={16} /> {sentenceResult === "none" ? "Start microphone test" : "Test again"}
            </button>
          )}
        </div>
      </section>

      <section className="card" aria-label="Step 2: test a question">
        <p className="label">Step 2</p>
        <h2 className="h3-size">Test question detection</h2>
        <p className="muted" style={{ margin: "4px 0 14px" }}>
          Say an interview question out loud (or play it on speaker), for example <i>"Can you tell me about yourself?"</i> Or tap a typed sample below.
        </p>
        <div className="heard" aria-live="polite">
          {qSource && <span className={`source-tag ${qSource === "actual" ? "actual" : "sim"}`}>{qSource === "actual" ? "Actual recognition" : "Typed sample: no microphone"}</span>}
          <div style={{ marginTop: 6 }}>
            {currentQ || (phase === "question" && interim) ? (
              <>
                {currentQ} {phase === "question" && interim && <span className="interim">{interim}…</span>}
              </>
            ) : (
              <span className="faint">{phase === "question" ? "Listening for a question…" : "No question yet."}</span>
            )}
          </div>
        </div>
        {qScore && currentQ && (
          <p style={{ margin: "10px 0 0" }}>
            <span className={`conf ${qScore.level === "reject" ? "uncertain" : qScore.level}`}>
              {qScore.level === "likely" ? "Detected: likely question" : qScore.level === "uncertain" ? "Detected: uncertain" : "Not detected as a question"}
            </span>{" "}
            <span className="small muted">
              score {qScore.score.toFixed(2)}
              {qScore.reasons.length ? `, ${qScore.reasons.join(", ")}` : ""}
            </span>
          </p>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
          {phase === "question" && listening ? (
            <button className="btn btn-danger btn-sm" onClick={() => listener.current?.stop()}>
              <Icon name="stop" size={15} /> Stop
            </button>
          ) : (
            <button className="btn btn-primary btn-sm" disabled={!support.speech || listening} onClick={() => begin("question")}>
              <Icon name="mic" size={16} /> Listen for a question
            </button>
          )}
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              className="btn btn-ghost btn-sm"
              disabled={listening}
              onClick={() => {
                setQSource("typed");
                setQHeard(q);
                setQScore(scoreQuestion(q));
                clear();
              }}
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      <section className="card" aria-label="Step 3: interview answer coach">
        <p className="label">Step 3</p>
        <h2 className="h3-size">Get an interview answer suggestion</h2>
        {sample || proStatus === "active" ? <>
          <p className="muted" style={{ margin: "4px 0 14px" }}>
            Uses {sample ? <>the fictional sample profile ({personName})</> : "your reviewed profile"}. If paid AI is not enabled, InterviewMate uses a clearly labelled local practice draft instead.
          </p>
          {ai !== "ready" && <Notice kind="info">Local answer coach is available. It does not call Gemini and is not a generative-AI answer. Use it to structure your own honest response.</Notice>}
          <button className="btn btn-gold btn-sm" disabled={!currentQ || items[0]?.status === "loading"} onClick={() => ask(currentQ, { force: true, illustrative: sample ? DEMO_QUESTIONS.find((item) => normaliseQuestion(item.question) === normaliseQuestion(currentQ))?.illustrative : undefined })}>
            <Icon name="spark" size={16} /> {ai === "ready" ? "Generate AI answer" : "Build practice answer"}
          </button>
          <div style={{ marginTop: 16 }}>
            {items.slice(0, 1).map((it) => (
              <SuggestionCard key={it.id} item={it} latest onRegenerate={() => regenerate(it.id)} />
            ))}
          </div>
        </> : <div className="mic-pro-lock">
          <span className="academy-kicker">{proStatus === "checking" ? "Checking membership" : "Pro feature"}</span>
          <h4>{proStatus === "checking" ? "Verifying your access…" : "Your personal answer coach is part of Pro."}</h4>
          <p>Free members can test the microphone and browser speech recognition, and try the fictional demo. Pro unlocks answers built from your own reviewed profile and the live interview copilot.</p>
          <button className="btn btn-primary" onClick={onUpgrade}>Unlock Pro <Icon name="lock" size={14}/></button>
        </div>}
      </section>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
        <button className="btn btn-text" onClick={() => { listener.current?.stop(); onBack(); }}>
          ← Back
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => { listener.current?.stop(); onLive(); }}>
          <Icon name="mic" size={16} /> Go to Live Copilot
        </button>
      </div>
    </main>
  );
}
