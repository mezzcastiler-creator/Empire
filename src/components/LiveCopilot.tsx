import { useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGE_LABELS, type ExtractResult, type Language } from "../../shared/types";
import { QuestionDetector, isEchoOfAnswer, type EmittedQuestion } from "../live/questionDetect";
import { sameQuestion } from "../live/dedupe";
import { RECOGNITION_LANGS, SpeechListener, detectSupport, type MicState } from "../live/speech";
import { useSuggestions } from "../live/useSuggestions";
import { PIPELINE_STEPS, pipelineView } from "../live/pipeline";
import { micHealth } from "../live/micHealth";
import { ScreenKeeper } from "../live/wakeLock";
import { decodeQuestion } from "../live/intents";
import { DEMO_QUESTIONS } from "../live/demo";
import { getStatus } from "../lib/api";
import { useTaglish } from "../lib/lang";
import { useMotion } from "../lib/motion";
import { SuggestionCard } from "./SuggestionCard";
import { Waveform } from "./Waveform";
import { VoiceConsent } from "./VoiceConsent";
import { CallAudioLink } from "./CallAudioLink";
import { QuestionHelper, RescueTray } from "./InterviewHelp";
import { SpeakerSense, canShareCallAudio, type LinkError, type Speaker } from "../live/speakerSense";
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
  kind: "speech" | "question";
  /** Who was speaking, when the call audio is linked. */
  who?: Speaker;
  followUpOf?: string;
}

interface Pending extends EmittedQuestion {
  id: string;
}

type Mode = "confirm" | "auto";

/** Fallback end-of-speech wait while the recogniser is still sending partial words. */
const INTERIM_PAUSE_MS = 1600;
const normaliseQuestion = (value: string) => value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
/** Speech recognition writes "so tell me about yourself"; show it as a sentence. */
const asSentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const isPhone = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

export function LiveCopilot({ profile, sample, personName, language, onLanguage, onExit, onSetup, onMicTest, voiceConsent, onVoiceConsent }: Props) {
  const support = useMemo(detectSupport, []);
  const phone = useMemo(isPhone, []);
  const motion = useMotion();
  const [taglish] = useTaglish();
  const [mic, setMic] = useState<MicState>(support.speech ? "idle" : "unsupported");
  const [micMsg, setMicMsg] = useState<string | undefined>(support.reason);
  const [lines, setLines] = useState<Line[]>([]);
  const [interim, setInterim] = useState("");
  const [mode, setMode] = useState<Mode>("auto");
  const [pending, setPending] = useState<Pending[]>([]);
  const [askConsent, setAskConsent] = useState(false);
  const [recLang, setRecLang] = useState("en-PH");
  const [manual, setManual] = useState("");
  const [aiTier, setAiTier] = useState<"loading" | "free" | "paid" | "unknown">("loading");
  const { items, ask, regenerate, clear: clearAnswers } = useSuggestions(profile, language, sample, aiTier);
  const [sessionStart, setSessionStart] = useState<number | null>(null);
  const [sessionEnd, setSessionEnd] = useState<number | null>(null);
  const [listenStart, setListenStart] = useState<number | null>(null);
  const [lastSpeechAt, setLastSpeechAt] = useState<number | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [now, setNow] = useState(Date.now());
  const [newAnswerChip, setNewAnswerChip] = useState(false);
  const [tlOpen, setTlOpen] = useState(false);
  const shareSupported = useMemo(canShareCallAudio, []);
  const sense = useRef<SpeakerSense | null>(null);
  const [senseReady, setSenseReady] = useState<SpeakerSense | null>(null);
  const [callLinked, setCallLinked] = useState(false);
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<LinkError | undefined>();
  const [usingTrack, setUsingTrack] = useState(false);
  const callLinkedRef = useRef(false);
  callLinkedRef.current = callLinked;
  const utteranceStart = useRef<number | null>(null);
  const speakTimer = useRef<number | undefined>(undefined);
  const lastSpeechRef = useRef<number | null>(null);
  const keeper = useRef<ScreenKeeper | null>(null);
  const lastUserScroll = useRef(0);
  const autoReveal = useRef(false);
  const answerRef = useRef<HTMLElement>(null);
  const nowRef = useRef<HTMLElement>(null);
  const stickToBottom = useRef(true);

  const heardSpeech = () => {
    const t = Date.now();
    setSpeaking(true);
    window.clearTimeout(speakTimer.current);
    speakTimer.current = window.setTimeout(() => setSpeaking(false), 900);
    // The health pill needs the time of the last recognised speech, but not on every word.
    if (!lastSpeechRef.current || t - lastSpeechRef.current > 500) setLastSpeechAt(t);
    lastSpeechRef.current = t;
  };

  useEffect(() => {
    getStatus().then((status) => setAiTier(status?.aiConfigured ? status.tier : "unknown"));
  }, []);

  const detector = useRef(new QuestionDetector());
  const pauseTimer = useRef<number | undefined>(undefined);
  const listener = useRef<SpeechListener | null>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const linesRef = useRef<Line[]>([]);
  linesRef.current = lines;
  const pendingRef = useRef<Pending[]>([]);
  pendingRef.current = pending;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const askRef = useRef(ask);
  askRef.current = ask;
  const bodyRef = useRef<HTMLDivElement>(null);

  const context = () =>
    linesRef.current
      .filter((line) => line.kind === "question")
      .map((line) => line.text)
      .join(" ")
      .slice(-300);

  function illustrativeFor(question: string) {
    if (!sample) return undefined;
    const target = normaliseQuestion(question);
    return DEMO_QUESTIONS.find((item) => normaliseQuestion(item.question) === target)?.illustrative;
  }

  /** waitForTap: never auto-answer (used when the user has just stopped listening). */
  function onDetected(q: EmittedQuestion, waitForTap = false) {
    // The candidate reading the suggested answer aloud is not a new question.
    const onScreen = itemsRef.current.slice(0, 2).flatMap((i) => [i.suggestion?.answer ?? "", i.quickDraft?.answer ?? ""]).filter(Boolean);
    if (isEchoOfAnswer(q.text, onScreen)) return;
    const illustrative = illustrativeFor(q.text);
    setLines((ls): Line[] => [...ls, { id: crypto.randomUUID(), text: q.text, kind: "question" as const, followUpOf: q.followUpOf }].slice(-200));
    // Auto mode answers confident detections (and follow-ups to a known question) with no tap.
    if (!waitForTap && modeRef.current === "auto" && q.level === "likely") {
      autoReveal.current = true;
      askRef.current(q.text, { context: context(), illustrative, followUpOf: q.followUpOf });
      return;
    }
    if (pendingRef.current.some((p) => sameQuestion(p.text, q.text))) return;
    setPending((ps) => [{ ...q, id: crypto.randomUUID() }, ...ps].slice(0, 4));
  }

  /** End-of-question timing: wait `delay` ms without speech, then look for a question. */
  function scheduleFlush(delay: number) {
    window.clearTimeout(pauseTimer.current);
    pauseTimer.current = window.setTimeout(() => runFlush(false), delay);
  }
  function runFlush(force: boolean) {
    const q = detector.current.flush(force);
    if (q) onDetected(q);
    else if (detector.current.holding) {
      // The question stopped mid-sentence ("What would you do if…"): wait a little longer for the rest.
      window.clearTimeout(pauseTimer.current);
      pauseTimer.current = window.setTimeout(() => runFlush(true), detector.current.holdDelay());
    }
  }

  useEffect(() => {
    const l = new SpeechListener(
      {
        onInterim: (t) => {
          setInterim(t);
          if (t) {
            heardSpeech();
            if (utteranceStart.current === null) utteranceStart.current = Date.now();
            // Still talking: push the end-of-question check back.
            if (detector.current.pending) scheduleFlush(INTERIM_PAUSE_MS);
          }
        },
        onFinal: (text) => {
          heardSpeech();
          const end = Date.now();
          const begin = utteranceStart.current ?? end - 2500;
          utteranceStart.current = null;
          const who: Speaker | undefined = callLinkedRef.current && sense.current ? sense.current.speakerBetween(begin - 400, end) : undefined;
          setLines((ls) => [...ls, { id: crypto.randomUUID(), text, kind: "speech" as const, who }].slice(-200));
          // With the call audio linked, your own answers never become questions to answer.
          if (who === "you") return;
          const q = detector.current.push(text);
          if (q) {
            window.clearTimeout(pauseTimer.current);
            onDetected(q);
          } else scheduleFlush(detector.current.endpointDelay());
        },
        onTrackFallback: () => setUsingTrack(false),
        onState: (s, m) => {
          setMic(s);
          setMicMsg(m);
          if (s === "listening") {
            setUserPaused(false);
            setSessionStart((t) => t ?? Date.now());
            setListenStart((t) => t ?? Date.now());
            setSessionEnd(null);
          }
          if (s !== "listening" && s !== "requesting" && s !== "reconnecting") {
            window.clearTimeout(pauseTimer.current);
            // A question cut off by Stop waits for a tap instead of starting an answer by itself.
            const q = detector.current.flush(true);
            if (q) onDetected(q, s === "idle");
          }
        },
      },
      recLang,
    );
    listener.current = l;
    keeper.current = new ScreenKeeper();
    return () => {
      // Leaving the screen: stop the microphone silently, so no question is flushed and no answer is requested.
      window.clearTimeout(pauseTimer.current);
      l.dispose();
      keeper.current?.release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the phone screen awake while listening (a locked screen stops speech recognition).
  useEffect(() => {
    if (mic === "listening" || mic === "reconnecting") keeper.current?.keepOn();
    else if (mic !== "requesting") keeper.current?.release();
  }, [mic]);

  useEffect(() => {
    const instance = new SpeakerSense();
    instance.onEnded = () => {
      setCallLinked(false);
      setUsingTrack(false);
      listener.current?.setTrack(null);
    };
    sense.current = instance;
    setSenseReady(instance);
    return () => instance.stop();
  }, []);

  async function linkCall() {
    if (!sense.current) return;
    setLinkError(undefined);
    setLinking(true);
    try {
      await sense.current.linkCall();
      setCallLinked(true);
      const track = sense.current.callTrack;
      listener.current?.setTrack(track);
      setUsingTrack(Boolean(track));
    } catch (err) {
      setLinkError(((err as Error).message as LinkError) || "failed");
    } finally {
      setLinking(false);
    }
  }
  function unlinkCall() {
    sense.current?.unlinkCall();
    listener.current?.setTrack(null);
    setCallLinked(false);
    setUsingTrack(false);
  }

  // The transcript follows new words only while the reader is at its bottom, with no smooth-scroll
  // animation per word, and it never moves the page itself.
  useEffect(() => {
    const el = bodyRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [lines, interim]);

  // Remember when the person last scrolled, so a new answer never yanks the page while they read.
  useEffect(() => {
    const mark = () => (lastUserScroll.current = Date.now());
    const opts = { passive: true } as AddEventListenerOptions;
    window.addEventListener("wheel", mark, opts);
    window.addEventListener("touchmove", mark, opts);
    window.addEventListener("keydown", mark);
    return () => {
      window.removeEventListener("wheel", mark);
      window.removeEventListener("touchmove", mark);
      window.removeEventListener("keydown", mark);
    };
  }, []);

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

  const latest = items[0];
  const latestId = latest?.id;
  // Speech that is only being heard changes many times a second; the status only needs to know whether there is any.
  const hearing = interim.trim() ? "1" : "";
  const pipe = useMemo(
    () => pipelineView(mic, hearing, latest && { status: latest.status, hasAnswer: Boolean(latest.suggestion), enhancing: latest.enhancing, retrying: latest.retrying, localDraft: latest.localDraft, illustrative: latest.illustrative }, aiTier === "paid"),
    [mic, hearing, latest, aiTier],
  );
  // Starting removes the big start card, which would leave the screen on the transcript further down.
  // Bring the question and answer area back into view once, when the session starts.
  useEffect(() => {
    if (!sessionStart) return;
    const el = nowRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.5) el.scrollIntoView({ block: "start", behavior: "auto" });
  }, [sessionStart]);

  // A new automatic answer comes into view, unless the person is scrolling: then a chip offers it.
  useEffect(() => {
    if (!latestId || !autoReveal.current) return;
    autoReveal.current = false;
    const el = answerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top >= 0 && r.top < window.innerHeight * 0.55) return;
    if (Date.now() - lastUserScroll.current < 2500) {
      setNewAnswerChip(true);
      return;
    }
    el.scrollIntoView({ block: "start", behavior: motion === "full" ? "smooth" : "auto" });
  }, [latestId, motion]);

  useEffect(() => {
    if (!newAnswerChip) return;
    const t = window.setTimeout(() => setNewAnswerChip(false), 9000);
    return () => window.clearTimeout(t);
  }, [newAnswerChip]);

  useEffect(() => setTlOpen(false), [latestId]);

  const listening = mic === "listening" || mic === "requesting" || mic === "reconnecting";
  const effectiveMic: MicState = userPaused && mic === "idle" ? "paused" : mic;
  const health = micHealth({ mic: effectiveMic, startedAt: listenStart, lastSpeechAt, now: Math.max(now, lastSpeechAt ?? 0) });
  const callAudio = <CallAudioLink supported={shareSupported} sense={senseReady} error={linkError} busy={linking} usingTrack={usingTrack} onLink={linkCall} onUnlink={unlinkCall} />;
  const elapsed = sessionStart ? Math.max(0, Math.floor(((sessionEnd ?? now) - sessionStart) / 1000)) : 0;
  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const aiLabel = !online
    ? { cls: "bad", text: "Offline" }
    : aiTier === "paid"
      ? { cls: "ok", text: "Quick answer + AI" }
      : aiTier === "loading"
        ? { cls: "", text: "Checking AI…" }
        : { cls: "", text: sample ? "Demo answers" : "Quick answers on this device" };
  const decoded = useMemo(() => (latest ? decodeQuestion(latest.question, profile, sample ? personName : undefined) : null), [latest, profile, sample, personName]);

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
    setListenStart(null);
    setLastSpeechAt(null);
    lastSpeechRef.current = null;
    listener.current?.start();
  }
  function restart() {
    listener.current?.stop();
    setListenStart(null);
    setLastSpeechAt(null);
    lastSpeechRef.current = null;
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
  function clearTranscript() {
    setLines([]);
    setInterim("");
    setPending([]);
    detector.current.reset();
  }
  function answerPending(p: Pending, text: string) {
    setPending((ps) => ps.filter((x) => x.id !== p.id));
    ask(text, { context: context(), illustrative: illustrativeFor(text), followUpOf: p.followUpOf });
  }
  function submitManual() {
    const q = manual.trim();
    if (q.length < 3) return;
    setLines((ls) => [...ls, { id: crypto.randomUUID(), text: q, kind: "question" }]);
    ask(q, { context: context(), illustrative: illustrativeFor(q) });
    setManual("");
  }
  function showAnswer() {
    setNewAnswerChip(false);
    answerRef.current?.scrollIntoView({ block: "start", behavior: motion === "full" ? "smooth" : "auto" });
  }

  const earlier = items.slice(1);
  const showTl = taglish || tlOpen;

  return (
    <main className="workspace live-studio">
      {/* 1. Listening status: always on screen. */}
      <div className="ws-top" role="region" aria-label="Interview session">
        <div className="ws-row">
          <div className="ws-timer" aria-label={`Session time ${clock}`}>
            {clock}
            <small>{sessionStart ? (sessionEnd ? "Session ended" : "Session") : "Not started"}</small>
          </div>
          <div className="ws-live-meter" aria-hidden="true">
            <Waveform active={mic === "listening"} speaking={speaking} />
          </div>
          {support.speech && (sessionStart || listening) && (
            <div className="ws-controls">
              {listening ? (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={pause} aria-label="Pause listening">
                    <Icon name="pause" size={15} /> <span className="hide-xs">Pause</span>
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={stop}>
                    <Icon name="stop" size={15} /> Stop
                  </button>
                </>
              ) : (
                <>
                  <button className="btn btn-primary btn-sm" onClick={start}>
                    <Icon name="mic" size={16} /> {effectiveMic === "paused" ? "Resume" : "Start"}
                  </button>
                  {effectiveMic === "paused" && (
                    <button className="btn btn-ghost btn-sm" onClick={stop} aria-label="Stop session">
                      <Icon name="stop" size={15} />
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        <div className="ws-pills">
          <span className={`pill health is-${health.level}`} aria-live="polite">
            <i /> {health.label}
          </span>
          <span className={`pill ${mode === "auto" ? "ok" : ""}`}>
            <i /> {mode === "auto" ? "Auto answers on" : "Auto answers off"}
          </span>
          <span className={`pill ${aiLabel.cls}`}>
            <i /> {aiLabel.text}
          </span>
        </div>
      </div>

      {health.detail && (health.level === "check" || health.level === "problem") && (
        <div className={`health-note is-${health.level}`} role={health.level === "problem" ? "alert" : "status"}>
          <Icon name={health.level === "problem" ? "alert" : "info"} size={18} />
          <p>{health.detail}</p>
          <div className="health-actions">
            {health.action === "restart" || health.level === "problem" ? (
              <button className="btn btn-primary btn-sm" onClick={restart}><Icon name="refresh" size={15} /> Restart listening</button>
            ) : null}
            <button className="btn btn-ghost btn-sm" onClick={() => { stop(); onMicTest(); }}><Icon name="mic" size={15} /> Test microphone</button>
          </div>
        </div>
      )}

      {askConsent && !voiceConsent && (
        <VoiceConsent
          aiAnswers={aiTier === "paid"}
          onAccept={() => {
            onVoiceConsent();
            setAskConsent(false);
            listener.current?.start();
          }}
          onCancel={() => setAskConsent(false)}
        />
      )}

      {micMsg && mic !== "listening" && <Notice kind={mic === "unsupported" || mic === "paused" || mic === "reconnecting" ? "info" : "error"}>{micMsg}</Notice>}

      {/* Before the first start: one big button and the honest essentials. */}
      {!sessionStart && !listening && (
        <section className="live-start" aria-label="Start the live coach">
          <p className="eyebrow">Live Interview Copilot</p>
          <h1 className="live-start-title">
            Tap once. <em>Answers appear by themselves.</em>
          </h1>
          <p className="live-start-sub">
            Answering as {sample ? <><b>{personName}</b> <span className="badge sample">Sample profile</span></> : <b>you</b>}
            {profile.job.title !== "Not stated" ? <> for <b>{profile.job.title}</b></> : null}. It finds the interviewer's questions, shows a suggested answer right away, and keeps it on screen.
          </p>
          {support.speech ? (
            <button className="btn btn-primary btn-lg live-start-btn" onClick={start}>
              <Icon name="mic" size={20} /> Start listening
            </button>
          ) : (
            <Notice kind="info">{support.reason}</Notice>
          )}
          <div className="live-start-links">
            <button className="btn btn-text btn-sm" onClick={() => { stop(); onMicTest(); }}>Test your microphone first</button>
            {sample && onSetup && <button className="btn btn-text btn-sm" onClick={() => { stop(); onSetup(); }}>Use my own resume</button>}
          </div>
          {phone ? (
            <p className="live-start-note">
              <Icon name="info" size={15} /> <span><b>On a phone:</b> join the interview on a laptop or another device with the speaker on, and keep this phone next to it. A browser can't hear Zoom or Meet running on this same phone.</span>
            </p>
          ) : (
            <p className="live-start-note">
              <Icon name="info" size={15} /> <span><b>On a laptop:</b> link the call's tab audio below so InterviewMate hears the interviewer directly and never answers your own voice.</span>
            </p>
          )}
        </section>
      )}
      {!sessionStart && !listening && shareSupported && callAudio}

      {/* 1b. Where the voice pipeline is: listening, speech heard, question found, answering, answer ready. */}
      {pipe && (
        <div className={`pipe step-${pipe.step}`}>
          <ol className="pipe-bar" aria-hidden="true">
            {PIPELINE_STEPS.map((name, i) => <li key={name} className={i < pipe.step ? "is-done" : i === pipe.step ? "is-now" : ""} title={name} />)}
          </ol>
          <p className="pipe-label"><span className="pipe-step">{PIPELINE_STEPS[pipe.step]}</span> {pipe.label}{pipe.detail && <small>{pipe.detail}</small>}</p>
        </div>
      )}

      {/* 2. The question that was detected. */}
      <section className="live-now" ref={nowRef} aria-label="Interviewer's question" aria-live="polite">
        <div className="live-now-head">
          <span className="live-now-label">{latest?.followUpOf ? "Follow-up question" : latest ? "Question detected" : "Interviewer's question"}</span>
          {latest?.followUpOf && <span className="badge">Follow-up</span>}
        </div>
        <p className={`live-now-q${latest ? "" : " is-empty"}`}>
          {latest ? asSentence(latest.question) : mic === "listening" ? "Listening for the interviewer's question…" : "The interviewer's question will appear here."}
        </p>
        {latest?.followUpOf && <p className="live-now-ref">Follow-up to: “{asSentence(latest.followUpOf)}”</p>}
        {interim && (
          <p className="live-now-hearing" aria-live="off">
            <span>Hearing</span> {interim}…
          </p>
        )}
      </section>

      {/* 3. The suggested answer: large, first, and visible without scrolling. */}
      <section className="live-answer" ref={answerRef} aria-label="Suggested answer">
        {latest ? (
          <SuggestionCard key={latest.id} item={latest} latest hero hideQuestion onRegenerate={(style) => regenerate(latest.id, style)} />
        ) : (
          <div className="live-answer-empty">
            <span className="live-answer-empty-label">Suggested answer</span>
            <p>{support.speech ? "Your answer appears here, in large text, as soon as a question is detected." : "Type a question below. Your answer will appear here in large text."}</p>
            <div className="live-answer-skeleton" aria-hidden="true"><i /><i /><i /></div>
          </div>
        )}
      </section>

      {/* 4. What they're asking, in plain English and Tagalog. */}
      {latest && decoded && (
        <section className="live-meaning" aria-label="What the question means">
          <p><b>What they're asking:</b> {decoded.meaningEn}</p>
          {showTl ? (
            <p className="live-meaning-tl" lang="tl"><b>Sa Tagalog:</b> {decoded.meaningTl}</p>
          ) : (
            <button className="btn btn-text btn-sm" onClick={() => setTlOpen(true)}>Show the Tagalog explanation</button>
          )}
          <details className="live-practice">
            <summary>Practise saying it in simple English <Icon name="chev" size={15} /></summary>
            <QuestionHelper key={latest.question} question={latest.question} profile={profile} personName={sample ? personName : undefined} compact />
          </details>
        </section>
      )}

      {pending.length > 0 && (
        <section className="live-pending" aria-label="Possible questions waiting for you">
          <p className="live-pending-head">Not sure these were questions. Tap to answer:</p>
          {pending.map((p) => (
            <PendingCard key={p.id} p={p} onAnswer={(t) => answerPending(p, t)} onDismiss={() => setPending((ps) => ps.filter((x) => x.id !== p.id))} />
          ))}
        </section>
      )}

      {newAnswerChip && (
        <button className="new-answer-chip" onClick={showAnswer}>
          <Icon name="arrow" size={15} /> New answer ready
        </button>
      )}

      <div className="live-grid">
        {earlier.length > 0 && (
          <details className="earlier">
            <summary>
              Earlier answers ({earlier.length}) <Icon name="chev" />
            </summary>
            {earlier.map((it) => (
              <SuggestionCard key={it.id} item={it} onRegenerate={(style) => regenerate(it.id, style)} />
            ))}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
              <button className="btn btn-text btn-sm" onClick={clearAnswers}>Clear answers</button>
            </div>
          </details>
        )}

        <RescueTray defaultOpen={false} />

        {/* 5. Transcript and history. */}
        <section className="transcript" aria-label="Live transcript">
          <div className="transcript-head">
            <strong>
              Live transcript <span className="source-tag actual">Actual recognition</span>
            </strong>
            <button className="btn btn-text btn-sm" onClick={clearTranscript} disabled={lines.length === 0 && !interim}>
              <Icon name="trash" size={15} /> Clear
            </button>
          </div>
          <div
            className="transcript-body"
            ref={bodyRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            }}
          >
            {lines.length === 0 && !interim && (
              <p className="empty">{support.speech ? "Recognised speech appears here while listening." : "Type a question below to get a suggested answer."}</p>
            )}
            {lines.map((l) => (
              <div key={l.id} className={`tline ${l.kind === "question" ? "isq" : ""}${l.who ? ` who-${l.who}` : ""}`}>
                <span>
                  {l.who && l.who !== "silent" && <b className="tline-who">{l.who === "interviewer" ? "Interviewer" : "You"}</b>}
                  {l.followUpOf && <b className="tline-who">Follow-up</b>}
                  {l.text}
                </span>
                <button className="btn btn-text" onClick={() => ask(l.text, { context: context(), illustrative: illustrativeFor(l.text), followUpOf: l.followUpOf })}>
                  {l.kind === "question" ? "Answer" : "Use as question"}
                </button>
              </div>
            ))}
            {interim && <p className="interim">{interim}…</p>}
          </div>
        </section>

        {/* 6. Typing fallback. */}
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

        {/* 7. Settings. */}
        <details className="card live-settings">
          <summary>Settings: automatic answers, languages{shareSupported ? ", call audio" : ""} <Icon name="chev" /></summary>
          <label className="switch" style={{ marginTop: 12 }}>
            <span>
              <b>Answer clear questions automatically</b>
              <span className="micsub">{mode === "auto" ? "ON · Clear questions and follow-ups are answered with no tap. Unclear speech waits for you." : "OFF · Review each detected question and tap Answer."}</span>
            </span>
            <input type="checkbox" checked={mode === "auto"} onChange={(event) => setMode(event.target.checked ? "auto" : "confirm")} aria-label="Answer clear questions automatically" />
          </label>
          <div className="exp-grid" style={{ marginTop: 14 }}>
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
          {(sessionStart !== null || !shareSupported) && <div style={{ marginTop: 14 }}>{callAudio}</div>}
          <p className="small faint" style={{ marginTop: 12 }}>
            {aiTier === "paid"
              ? "Each answer appears at once from your profile (made on this device), then the AI improves it in the background. The label always says which one you are reading."
              : sample
                ? "Demo mode uses the fictional sample profile and scripted examples. No real resume is needed."
                : "Answers are made on this device from the profile you reviewed. Your profile is not sent to a free AI service."}
          </p>
        </details>

        {/* 8. How it works, honestly. */}
        <details className="card-quiet">
          <summary style={{ cursor: "pointer", listStyle: "none", fontWeight: 700, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            How listening works (phones, laptops, privacy) <Icon name="chev" />
          </summary>
          <ul className="bullets" style={{ marginTop: 10 }}>
            <li>It hears what <b>this device's microphone</b> picks up. A website can't read another app's sound unless you share it.</li>
            <li>
              <b>Laptop (Chrome or Edge):</b> link the call's tab audio (or system audio on Windows). The interviewer arrives on that channel and you on the microphone, so your own answers are never treated as questions. It compares loudness only; it does not recognise voices.
            </li>
            <li>
              <b>Phone:</b> a browser can't capture Zoom, Meet or Messenger audio from another app on the same phone, and the call app usually holds the microphone. Use a <b>second device</b>: run the call on a laptop or tablet with the speaker on, and keep this phone next to it with InterviewMate listening.
            </li>
            <li>Without call audio, it judges by wording: questions to you are answered, first-person statements ("I handled…") are ignored. It is not speaker identification, so check the detected question before you use an answer.</li>
            <li>The screen stays on while listening. If you leave the page, listening pauses and resumes by itself when you come back within 2 minutes.</li>
            <li>In Chrome and Edge, speech is turned into text by the browser maker's online service. Nothing is recorded or stored by InterviewMate.</li>
          </ul>
        </details>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 26 }}>
        <button className="btn btn-text" onClick={() => { stop(); onExit(); }}>
          ← Back
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => { stop(); onMicTest(); }}>
          <Icon name="mic" size={15} /> Test microphone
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
        <span className={`conf ${p.level} conf-meter`} title={`Confidence ${Math.round(p.score * 100)}%`}>
          <span className="bars" aria-hidden="true"><b /><b /><b /></span>
          {p.level === "likely" ? "Likely question" : "Not sure"}
        </span>
        {p.kind === "follow-up" && <span className="badge">Follow-up</span>}
      </div>
      <textarea className="textarea q-edit" style={{ minHeight: 60, marginTop: 8 }} value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit detected question" />
      {p.level === "uncertain" && p.reasons.length > 0 && <p className="why-uncertain" style={{ marginTop: 6 }}>Not sure because it {p.reasons.join(", ")}.</p>}
      <div className="pending-actions" style={{ marginTop: 8 }}>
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
