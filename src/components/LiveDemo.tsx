import { useEffect, useMemo, useRef, useState } from "react";
import type { Language } from "../../shared/types";
import { DEMO_PERSON, DEMO_PROFILE, DEMO_QUESTIONS } from "../live/demo";
import { QuestionDetector, type EmittedQuestion } from "../live/questionDetect";
import { useSuggestions } from "../live/useSuggestions";
import { decodeQuestion } from "../live/intents";
import { preloadVoices, speak, stopSpeaking, ttsSupported } from "../live/tts";
import { useMotion } from "../lib/motion";
import { SuggestionCard } from "./SuggestionCard";
import { Icon } from "./ui";

// "Watch a live demonstration": a scripted call that runs by itself. The interviewer's lines are
// recorded voices reading a script and the candidate is fictional, so it says "Simulated" everywhere.
// What is real: the transcript goes through the same question detector as the live copilot, and the
// answers come from the same on-device answer builder, with the same labels.

export interface DemoTurn {
  who: "interviewer" | "candidate";
  /** What is said (and spoken by the recorded voice). */
  say: string;
  /** How speech recognition writes it: lower case, no punctuation. Several parts = a pause between them. */
  heard: string[];
  /** One line on what to notice. */
  note: string;
}

export const DEMO_SCRIPT: DemoTurn[] = [
  { who: "interviewer", say: "Can you tell me a little about yourself?", heard: ["can you tell me a little about yourself"], note: "No question mark from speech recognition: the question is still found, and the answer appears by itself." },
  { who: "candidate", say: "Sure. I'm a beginner virtual assistant focusing on e-commerce support.", heard: ["sure i'm a beginner virtual assistant focusing on e-commerce support"], note: "The candidate's own words are not treated as a question, so no answer is made." },
  { who: "interviewer", say: "Can you give me an example?", heard: ["can you give me an example"], note: "A follow-up: it is answered with the earlier question in mind." },
  { who: "interviewer", say: DEMO_QUESTIONS[1].question, heard: ["what would you do if", "a product detail was missing from the source sheet"], note: "A pause after “if” does not cut the question in half: it waits for the rest." },
  { who: "interviewer", say: DEMO_QUESTIONS[4].question, heard: ["why are you interested in this junior e-commerce virtual assistant role"], note: "Every answer is labelled: a quick answer made on this device, or an illustrative example. None of it is presented as live AI." },
];

const WORD_MS = 330;
const READ_MS = 7000;
const normalise = (value: string) => value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
const asSentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

interface Line {
  id: number;
  who: DemoTurn["who"];
  text: string;
  question?: boolean;
}

type Stage = "ready" | "playing" | "finished";

export function LiveDemo({ language, onLive, onPractice, onSetup }: { language: Language; onLive: () => void; onPractice: () => void; onSetup?: () => void }) {
  const motion = useMotion();
  const [stage, setStage] = useState<Stage>("ready");
  const [turn, setTurn] = useState(0);
  const [voice, setVoice] = useState(ttsSupported());
  const [talking, setTalking] = useState<DemoTurn["who"] | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [interim, setInterim] = useState("");
  const [waiting, setWaiting] = useState(false);
  const { items, ask, regenerate, clear } = useSuggestions(DEMO_PROFILE, language, true, "unknown");
  const detector = useRef(new QuestionDetector());
  const token = useRef(0);
  const timers = useRef<number[]>([]);
  const lineId = useRef(0);
  /** The script turn whose question was last sent for an answer. */
  const askedTurn = useRef(-1);
  const turnRef = useRef(0);
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const answerRef = useRef<HTMLElement>(null);
  const latest = items[0];
  const decoded = useMemo(() => (latest ? decodeQuestion(latest.question, DEMO_PROFILE, DEMO_PERSON) : null), [latest]);

  useEffect(() => {
    void preloadVoices();
    return () => {
      token.current++;
      timers.current.forEach((t) => window.clearTimeout(t));
      stopSpeaking();
    };
  }, []);

  const later = (fn: () => void, ms: number, t = token.current) => {
    timers.current.push(window.setTimeout(() => t === token.current && fn(), ms));
  };
  const addLine = (who: DemoTurn["who"], text: string, question = false) => setLines((ls) => [...ls, { id: ++lineId.current, who, text, question }]);

  function onQuestion(q: EmittedQuestion, t: number) {
    if (t !== token.current) return;
    addLine("interviewer", q.text, true);
    askedTurn.current = turnRef.current;
    const illustrative = DEMO_QUESTIONS.find((item) => normalise(item.question) === normalise(q.text))?.illustrative;
    ask(q.text, { illustrative, followUpOf: q.followUpOf });
    setWaiting(true);
  }

  function flushLater(delay: number, t: number) {
    later(() => {
      const q = detector.current.flush(false);
      if (q) onQuestion(q, t);
      else if (detector.current.holding) later(() => { const held = detector.current.flush(true); if (held) onQuestion(held, t); }, detector.current.holdDelay(), t);
    }, delay, t);
  }

  /** Plays one turn: the voice and a word-by-word transcript, then hands the words to the detector. */
  function play(index: number) {
    const item = DEMO_SCRIPT[index];
    const t = token.current;
    if (!item) {
      setStage("finished");
      return;
    }
    setTurn(index);
    turnRef.current = index;
    setWaiting(false);
    const words = item.heard.join(" ").split(" ");
    const breaks = item.heard.reduce<number[]>((acc, part) => [...acc, (acc[acc.length - 1] ?? 0) + part.split(" ").length], []);
    let spoken = false;
    let revealed = false;
    const done = () => {
      if (!spoken || !revealed || t !== token.current) return;
      setTalking(null);
      if (item.who === "candidate") later(() => play(index + 1), 1800, t);
      // Safety net: if no question was picked up from this turn, the demo still moves on.
      else later(() => { if (askedTurn.current !== index) play(index + 1); }, 6500, t);
    };
    setTalking(item.who);
    if (item.who === "interviewer" && voiceRef.current && ttsSupported()) {
      const ok = speak(item.say, { role: "interviewer", rate: 0.95, onEnd: () => { spoken = true; done(); } });
      if (!ok) spoken = true;
      later(() => { spoken = true; done(); }, words.length * WORD_MS + 6000, t);
    } else spoken = true;
    let shownWords = 0;
    let partStart = 0;
    const step = () => {
      shownWords++;
      const brk = breaks.indexOf(shownWords);
      if (brk !== -1) {
        // A final result from "speech recognition": exactly what the live copilot receives.
        const part = words.slice(partStart, shownWords).join(" ");
        partStart = shownWords;
        setInterim("");
        if (item.who === "candidate") addLine("candidate", part);
        else addLine("interviewer", part);
        const q = detector.current.push(part);
        if (q) onQuestion(q, t);
        else flushLater(detector.current.endpointDelay(), t);
      } else setInterim(words.slice(partStart, shownWords).join(" "));
      if (shownWords < words.length) later(step, brk !== -1 && brk < breaks.length - 1 ? 900 : WORD_MS, t);
      else {
        revealed = true;
        done();
      }
    };
    later(step, 250, t);
  }

  // After an answer is on screen, give time to read it, then move on.
  const latestDone = latest?.status === "done" ? latest.id : undefined;
  useEffect(() => {
    if (!latestDone || !waiting || stage !== "playing") return;
    setWaiting(false);
    const el = answerRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.6) el.scrollIntoView({ block: "start", behavior: motion === "full" ? "smooth" : "auto" });
    }
    later(() => play(turn + 1), READ_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestDone, waiting, stage]);

  function start() {
    token.current++;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    stopSpeaking();
    detector.current.reset();
    askedTurn.current = -1;
    clear();
    setLines([]);
    setInterim("");
    setStage("playing");
    // play() reads token.current, which start() has just changed: run it after this render.
    window.setTimeout(() => play(0), 0);
  }
  function stop() {
    token.current++;
    timers.current.forEach((t) => window.clearTimeout(t));
    stopSpeaking();
    setTalking(null);
    setInterim("");
    setStage("finished");
  }
  function next() {
    token.current++;
    timers.current.forEach((t) => window.clearTimeout(t));
    stopSpeaking();
    setTalking(null);
    setInterim("");
    const n = turn + 1;
    window.setTimeout(() => play(n), 0);
  }

  const current = DEMO_SCRIPT[turn];

  return (
    <section className="live-demo workspace live-studio" aria-label="Simulated live interview demonstration">
      <div className="ws-top demo-top">
        <div className="ws-row">
          <div className="ws-timer">
            {stage === "playing" ? `${Math.min(turn + 1, DEMO_SCRIPT.length)}/${DEMO_SCRIPT.length}` : "Demo"}
            <small>Simulated call</small>
          </div>
          <div className="ws-controls">
            {stage === "playing" ? (
              <>
                <button className="btn btn-ghost btn-sm" onClick={next} disabled={turn >= DEMO_SCRIPT.length - 1}>Next <Icon name="arrow" size={14} /></button>
                <button className="btn btn-danger btn-sm" onClick={stop}><Icon name="stop" size={14} /> Stop</button>
              </>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={start}><Icon name="play" size={15} /> {stage === "finished" ? "Watch again" : "Watch"}</button>
            )}
          </div>
        </div>
        <div className="ws-pills">
          <span className="pill warn"><i /> Simulated interview</span>
          <span className={`pill ${talking ? "ok" : ""}`}><i /> {talking === "interviewer" ? "Interviewer speaking" : talking === "candidate" ? "Candidate speaking" : stage === "playing" ? "Listening" : "Not playing"}</span>
          {ttsSupported() && (
            <button className="pill pill-btn" aria-pressed={voice} onClick={() => { if (voice) stopSpeaking(); setVoice(!voice); }}>
              <Icon name="volume" size={13} /> Voice {voice ? "on" : "off"}
            </button>
          )}
        </div>
      </div>

      <p className="demo-label">
        <b>Simulated.</b> The interviewer is a recorded voice reading a script, and {DEMO_PERSON} is a fictional candidate with a sample resume. The question detection and the answers are the real
        InterviewMate engine, running on this device.
      </p>

      {stage === "ready" && (
        <div className="live-start demo-start">
          <h2 className="live-start-title">Watch a live interview, <em>hands free.</em></h2>
          <p className="live-start-sub">An interviewer asks {DEMO_SCRIPT.filter((t) => t.who === "interviewer").length} questions out loud. Watch the transcript appear, the question get picked up, and the answer show by itself, with Tagalog help and the resume lines it used.</p>
          <button className="btn btn-primary btn-lg live-start-btn" onClick={start}><Icon name="play" size={18} /> Watch the demonstration</button>
          <p className="live-start-note"><Icon name="volume" size={15} /> <span>Turn your sound on to hear the interviewer. No microphone is used in this demo.</span></p>
        </div>
      )}

      {stage !== "ready" && (
        <>
          {current && stage === "playing" && <p className="demo-note" aria-live="polite"><Icon name="info" size={15} /> {current.note}</p>}

          <section className="live-now" aria-label="Interviewer's question" aria-live="polite">
            <div className="live-now-head">
              <span className="live-now-label">{latest?.followUpOf ? "Follow-up question" : latest ? "Question detected" : "Interviewer's question"}</span>
              <span className="badge sample">Simulated</span>
            </div>
            <p className={`live-now-q${latest ? "" : " is-empty"}`}>{latest ? asSentence(latest.question) : "Listening for the interviewer's question…"}</p>
            {latest?.followUpOf && <p className="live-now-ref">Follow-up to: “{asSentence(latest.followUpOf)}”</p>}
            {interim && <p className="live-now-hearing"><span>Hearing</span> {interim}…</p>}
          </section>

          <section className="live-answer" ref={answerRef} aria-label="Suggested answer">
            {latest ? (
              <SuggestionCard key={latest.id} item={latest} latest hero hideQuestion onRegenerate={(style) => regenerate(latest.id, style)} />
            ) : (
              <div className="live-answer-empty">
                <span className="live-answer-empty-label">Suggested answer</span>
                <p>The answer appears here by itself, as soon as the question is detected.</p>
                <div className="live-answer-skeleton" aria-hidden="true"><i /><i /><i /></div>
              </div>
            )}
          </section>

          {latest && decoded && (
            <section className="live-meaning" aria-label="What the question means">
              <p><b>What they're asking:</b> {decoded.meaningEn}</p>
              <p className="live-meaning-tl" lang="tl"><b>Sa Tagalog:</b> {decoded.meaningTl}</p>
            </section>
          )}

          <section className="transcript" aria-label="Simulated transcript">
            <div className="transcript-head"><strong>Transcript <span className="source-tag">Simulated</span></strong></div>
            <div className="transcript-body demo-transcript">
              {lines.map((l) => (
                <div key={l.id} className={`tline ${l.question ? "isq" : ""} who-${l.who === "candidate" ? "you" : "interviewer"}`}>
                  <span><b className="tline-who">{l.question ? "Question found" : l.who === "candidate" ? `${DEMO_PERSON} (candidate)` : "Interviewer"}</b>{l.text}</span>
                </div>
              ))}
              {interim && <p className="interim">{interim}…</p>}
            </div>
          </section>
        </>
      )}

      {stage === "finished" && (
        <div className="card demo-end">
          <h3>That's how it works on a real call.</h3>
          <p className="muted">On a real call, you tap Start listening once. InterviewMate hears the interviewer through this device's microphone (or the call's tab audio on a laptop) and does the same thing.</p>
          <div className="cta-stack">
            <button className="btn btn-primary" onClick={onLive}><Icon name="mic" size={16} /> Try the live copilot</button>
            <button className="btn btn-ghost" onClick={onPractice}>Practise answering out loud</button>
            {onSetup && <button className="btn btn-text" onClick={onSetup}>Use my own resume</button>}
          </div>
        </div>
      )}
    </section>
  );
}
