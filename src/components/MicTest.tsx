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

export function MicTest({ profile, sample, personName, language, voiceConsent, onVoiceConsent, onBack, onLive }: Props) {
  const support = useMemo(detectSupport, []);
  const provider = useMemo(speechProvider, []);
  const secure = typeof window !== "undefined" && window.isSecureContext;
  const [perm, setPerm] = useState<"granted" | "denied" | "prompt" | "unknown">("unknown");
  const [ai, setAi] = useState<"checking" | "ready" | "missing" | "unreachable" | "restricted">("checking");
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
        if (s !== "listening" && s !== "requesting") {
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
      l.stop();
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

  const listening = mic === "listening" || mic === "requesting";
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
        <h2>
          Check you're <em>ready</em> before the interview
        </h2>
        <p>Check your microphone, question detection, and answer workflow. If your interview is running in Zoom or Meet on this same phone, this page cannot capture that app's internal audio; use a second device on speaker or type the question.</p>
      </header>

      <section className="card" aria-label="Readiness checks">
        <h3 style={{ fontSize: 21 }}>Readiness</h3>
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
          title="Recognition actually working"
          detail={
            sentenceResult === "ok"
              ? "Your speech was turned into text (see step 1)."
              : sentenceResult === "silent"
                ? "The microphone opened but no speech was recognised."
                : sentenceResult === "failed"
                  ? "The test stopped with an error."
                  : "Not tested yet. Only a real transcript proves this."
          }
          tag={sentenceResult === "ok" ? "Working" : sentenceResult === "none" ? "Untested" : "Not working"}
        />
        <Row
          state={ai === "ready" ? "pass" : ai === "checking" ? "pending" : "warn"}
          title="Generative AI service (optional)"
          detail={
            ai === "ready"
              ? "Paid AI and Pro access are configured. Step 3 measures real response time."
              : ai === "checking"
                ? "Checking…"
                : ai === "missing"
                  ? PREVIEW
                    ? "Not connected in this preview. Deploy with a Gemini key to test the fictional demo."
                    : "The site owner hasn't added GEMINI_API_KEY yet."
                  : ai === "restricted"
                    ? "Live generative AI requires a paid Gemini tier and active Pro membership. The free local practice coach is still available."
                    : "The server couldn't be reached. The local practice coach is still available."
          }
          tag={ai === "ready" ? "AI service configured" : ai === "checking" ? "Checking" : "Local coach available"}
        />
      </section>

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
        <h3>Say a test sentence</h3>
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
              <b>Permission was granted, but nothing was recognised</b> in {NO_SPEECH_MS / 1000} seconds. Check the microphone isn't muted or used by another app (like Zoom), speak
              closer, and try again.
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
        <h3>Test question detection</h3>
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

      <section className="card" aria-label="Step 3: AI answer">
        <p className="label">Step 3</p>
        <h3>Get an interview answer suggestion</h3>
        <p className="muted" style={{ margin: "4px 0 14px" }}>
          Uses {sample ? <>the fictional sample profile ({personName})</> : "your reviewed profile"}. If paid AI is not enabled, InterviewMate uses a clearly labelled local practice draft instead.
        </p>
        {ai !== "ready" && <Notice kind="info">Local practice coach is available. It does not call Gemini and is not a generative-AI answer. Use it to structure your own honest response.</Notice>}
        <button className="btn btn-gold btn-sm" disabled={!currentQ || items[0]?.status === "loading"} onClick={() => ask(currentQ, { force: true, illustrative: sample ? DEMO_QUESTIONS.find((item) => normaliseQuestion(item.question) === normaliseQuestion(currentQ))?.illustrative : undefined })}>
          <Icon name="spark" size={16} /> {ai === "ready" ? "Generate AI answer" : "Build practice answer"}
        </button>
        <div style={{ marginTop: 16 }}>
          {items.slice(0, 1).map((it) => (
            <SuggestionCard key={it.id} item={it} latest onRegenerate={() => regenerate(it.id)} />
          ))}
        </div>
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
