import { useEffect, useMemo, useRef, useState } from "react";
import type { ExtractResult, Language } from "../../shared/types";
import type { IllustrativeRaw } from "../live/demo";
import { useSuggestions } from "../live/useSuggestions";
import { SpeechListener, detectSupport, speechProvider, type MicState } from "../live/speech";
import { INTERVIEWERS, getInterviewer, preloadVoices, setInterviewer, speak, stopSpeaking, ttsSupported, type InterviewerId } from "../live/tts";
import { reviewAnswer, type AnswerReview } from "../live/answerReview";
import { useTaglish } from "../lib/lang";
import { SuggestionCard } from "./SuggestionCard";
import { QuestionHelper, RescueTray } from "./InterviewHelp";
import { InterviewerArt, YouArt } from "./landing/Illustrations";
import { LiveDemo } from "./LiveDemo";
import { Icon, Notice } from "./ui";
import "./interview.css";

// The interview simulator: a call you take part in. A simulated interviewer asks each question out
// loud with live captions; you answer out loud (speech-to-text) or by typing; you get Tagalog help,
// simple English lines and friendly feedback after each answer. Questions are scripted and the
// interviewer's voice is a natural recording made offline with an open-source voice model (the
// browser's voice reads questions built from the person's own job post). It is practice, and it
// says so.

export interface ScriptedQuestion {
  question: string;
  illustrative?: IllustrativeRaw;
}

interface Props {
  profile: ExtractResult;
  questions: ScriptedQuestion[];
  /** Sample (fictional) profile vs. the user's own. */
  sample: boolean;
  personName: string;
  language: Language;
  onSetup?: () => void;
  onLive: () => void;
  onExit: () => void;
}

type Phase = "ready" | "asking" | "answer" | "review" | "finished";

interface Result {
  question: string;
  answer: string;
  review: AnswerReview;
}

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function DemoInterview({ profile, questions, sample, personName, language, onSetup, onLive, onExit }: Props) {
  const [taglish] = useTaglish();
  const [phase, setPhase] = useState<Phase>("ready");
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState("");
  const [voice, setVoice] = useState(ttsSupported());
  const [slow, setSlow] = useState(false);
  const [who, setWho] = useState<InterviewerId>(getInterviewer);
  const iv = INTERVIEWERS[who];
  const [talking, setTalking] = useState(false);
  const [answer, setAnswer] = useState("");
  const [interim, setInterim] = useState("");
  const [mic, setMic] = useState<MicState>("idle");
  const [micMsg, setMicMsg] = useState<string | undefined>();
  const [typing, setTyping] = useState(false);
  const [consent, setConsent] = useState(false);
  const [askConsent, setAskConsent] = useState(false);
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [results, setResults] = useState<Result[]>([]);
  const [review, setReview] = useState<AnswerReview | null>(null);
  const [watch, setWatch] = useState(false);
  const support = useMemo(detectSupport, []);
  const { items, ask, regenerate, clear } = useSuggestions(profile, language, sample);
  const reveal = useRef<number | undefined>(undefined);
  // Each question gets a token; timers from an earlier question check it and do nothing once stale.
  const askToken = useRef(0);
  const timers = useRef<number[]>([]);
  const listener = useRef<SpeechListener | null>(null);
  const answerRef = useRef("");
  answerRef.current = answer;
  const q = questions[index];
  const recording = mic === "listening" || mic === "requesting" || mic === "reconnecting";

  useEffect(() => {
    const l = new SpeechListener({
      onInterim: (t) => setInterim(t),
      onFinal: (t) => setAnswer((a) => `${a}${a ? " " : ""}${t}`.trim()),
      onState: (state, message) => { setMic(state); setMicMsg(message); },
    }, "en-PH");
    listener.current = l;
    void preloadVoices();
    return () => { l.dispose(); window.clearInterval(reveal.current); timers.current.forEach((t) => window.clearTimeout(t)); askToken.current++; stopSpeaking(); };
  }, []);

  useEffect(() => {
    if (phase !== "answer" || !started) return;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [phase, started]);

  const elapsed = started ? Math.max(0, Math.round((now - started) / 1000)) : 0;

  function clearTimers() {
    window.clearInterval(reveal.current);
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  }

  function later(fn: () => void, ms: number) {
    timers.current.push(window.setTimeout(fn, ms));
  }

  function revealByTimer(text: string, onDone: () => void) {
    const words = text.split(" ");
    const token = askToken.current;
    let n = 0;
    window.clearInterval(reveal.current);
    reveal.current = window.setInterval(() => {
      if (token !== askToken.current) { window.clearInterval(reveal.current); return; }
      n++;
      setShown(words.slice(0, n).join(" "));
      if (n >= words.length) { window.clearInterval(reveal.current); onDone(); }
    }, slow ? 320 : 240);
  }

  function beginAnswer(qi: number) {
    setTalking(false);
    setPhase("answer");
    setStarted(Date.now());
    setNow(Date.now());
    const item = questions[qi];
    if (item) ask(item.question, { illustrative: item.illustrative });
  }

  function askQuestion(qi: number) {
    const item = questions[qi];
    if (!item) return;
    listener.current?.stop();
    stopSpeaking();
    clearTimers();
    const token = ++askToken.current;
    setIndex(qi);
    setPhase("asking");
    setShown("");
    setAnswer("");
    setInterim("");
    setReview(null);
    setTyping(false);
    setStarted(null);
    const text = item.question;
    if (voice && ttsSupported()) {
      let gotWord = false;
      let finished = false;
      const finish = () => {
        if (finished || token !== askToken.current) return;
        finished = true;
        clearTimers();
        setShown(text);
        beginAnswer(qi);
      };
      setTalking(true);
      const ok = speak(text, {
        role: "interviewer",
        rate: slow ? 0.8 : 0.95,
        onWord: (charIndex) => {
          if (token !== askToken.current) return;
          gotWord = true;
          const end = text.indexOf(" ", charIndex + 1);
          setShown(text.slice(0, end === -1 ? text.length : end));
        },
        onEnd: finish,
      });
      // Some voices never report word timings: fall back to a timed caption.
      later(() => { if (!gotWord && !finished && token === askToken.current) revealByTimer(text, () => undefined); }, 700);
      if (!ok) { finished = true; revealByTimer(text, () => beginAnswer(qi)); return; }
      // Safety net if the voice never reports the end.
      later(finish, Math.max(6000, text.split(" ").length * 650));
    } else {
      setTalking(true);
      revealByTimer(text, () => beginAnswer(qi));
    }
  }

  function repeat() {
    if (!q) return;
    if (voice && ttsSupported()) {
      setTalking(true);
      speak(q.question, { role: "interviewer", rate: slow ? 0.8 : 0.95, onEnd: () => setTalking(false) });
    }
  }

  function startRecording() {
    if (!consent) { setAskConsent(true); return; }
    stopSpeaking();
    setTyping(false);
    listener.current?.start();
  }

  function finishAnswer() {
    listener.current?.stop();
    const text = `${answerRef.current} ${interim}`.trim();
    setInterim("");
    const r = reviewAnswer(text, elapsed, profile);
    setReview(r);
    setResults((list) => [...list.filter((x) => x.question !== q.question), { question: q.question, answer: text, review: r }]);
    setPhase("review");
  }

  function restart() {
    listener.current?.stop();
    askToken.current++;
    clearTimers();
    stopSpeaking();
    clear();
    setResults([]);
    setReview(null);
    setAnswer("");
    setShown("");
    setIndex(0);
    setPhase("ready");
  }

  const last = index >= questions.length - 1;
  const latest = items[0];
  const provider = speechProvider();
  const youState = recording ? "Speaking" : phase === "answer" ? "Your turn" : "Listening";

  if (watch) {
    return (
      <main className="sim">
        <LiveDemo language={language} onLive={onLive} onSetup={onSetup} onPractice={() => setWatch(false)} />
        <div className="sim-foot">
          <button className="btn btn-text" onClick={() => setWatch(false)}>← Back to the demo choices</button>
        </div>
      </main>
    );
  }

  return (
    <main className="sim">
      {sample && phase === "ready" && (
        <section className="demo-choose" aria-label="Choose a demo">
          <article className="demo-choice is-main">
            <span className="demo-choice-tag">Hands free · 2 minutes</span>
            <h2>Watch a live demonstration</h2>
            <p>A simulated interviewer asks questions out loud. Watch the transcript appear, the question get picked up, and the answer show by itself, with Tagalog help and the resume lines it used.</p>
            <button className="btn btn-primary" onClick={() => setWatch(true)}><Icon name="play" size={16} /> Watch the demonstration</button>
          </article>
          <article className="demo-choice">
            <span className="demo-choice-tag">You answer</span>
            <h2>Practise with your own background</h2>
            <p>Answer out loud yourself and get feedback. Start now as the fictional sample candidate, or add your resume and choose your niche and position. Your resume file is read on this device.</p>
            <div className="demo-choice-actions">
              <button className="btn btn-ghost" onClick={() => askQuestion(0)}><Icon name="mic" size={16} /> Practise as the sample</button>
              {onSetup && <button className="btn btn-text" onClick={onSetup}>Use my own resume</button>}
            </div>
          </article>
        </section>
      )}
      <header className="sim-head">
        <h2>{sample ? "Interview simulator" : "Practice interview"}: practise a real-feeling call.</h2>
        <p>The interviewer asks each question out loud. You answer out loud or by typing, with simple English lines on screen to help you. After each answer you get friendly feedback.</p>
        {taglish && <p className="sim-tl" lang="tl">Parang totoong interview: magsasalita ang interviewer, at sasagot ka. May tulong sa Tagalog at simpleng English.</p>}
      </header>

      <section className={`sim-call phase-${phase}`} aria-label="Simulated video call">
        <div className="sim-bar">
          <span className="sim-rec" aria-hidden="true" />
          <span className="sim-bar-title">Practice call</span>
          <span className="sim-count">Question {Math.min(index + 1, questions.length)} of {questions.length}</span>
          {phase === "answer" && <span className="sim-timer" aria-label={`Answer time ${fmt(elapsed)}`}>{fmt(elapsed)}</span>}
          <span className="sim-sample">{sample ? "Fictional" : "Practice"}</span>
        </div>
        <div className="sim-tiles">
          <figure className={`sim-tile${talking ? " is-speaking" : ""}`}>
            <InterviewerArt className="sim-art" who={who} />
            <figcaption><span>{iv.name}, interviewer</span>{talking && <em>speaking</em>}</figcaption>
          </figure>
          <figure className={`sim-tile sim-you${recording ? " is-speaking" : ""}${phase === "answer" && !recording ? " is-turn" : ""}`}>
            <YouArt className="sim-art" />
            <figcaption><span>You</span><em className={phase === "answer" || recording ? "" : "is-quiet"}>{youState}</em></figcaption>
          </figure>
        </div>
        <p className="sim-caption" aria-live="polite">
          {phase === "ready" ? <span className="sim-muted">Press Start. The interviewer will ask {questions.length} questions out loud.</span> : <><b>{iv.name}:</b> {shown}{phase === "asking" && <span className="lc-caret" aria-hidden="true" />}</>}
        </p>
        <div className="sim-controls">
          {phase === "ready" && <button className="btn btn-primary" onClick={() => askQuestion(0)}><Icon name="play" size={16} /> Start the interview</button>}
          {(phase === "asking" || phase === "answer") && <button className="btn btn-ghost btn-sm" onClick={repeat} disabled={!voice}><Icon name="refresh" size={15} /> Repeat question</button>}
          {ttsSupported() ? (
            <div className="sim-settings">
              <div className="sim-who" role="group" aria-label="Interviewer voice">
                {(Object.keys(INTERVIEWERS) as InterviewerId[]).map((id) => (
                  <button key={id} className={who === id ? "is-on" : ""} aria-pressed={who === id} onClick={() => { setInterviewer(id); setWho(id); }}>
                    {INTERVIEWERS[id].name}<small>{id === "maya" ? "woman" : "man"}</small>
                  </button>
                ))}
              </div>
              <button className="sim-toggle" aria-pressed={slow} onClick={() => setSlow(!slow)}>
                <span>Slow voice</span><b aria-hidden="true">{slow ? "On" : "Off"}</b>
              </button>
              <button className="sim-toggle" aria-pressed={voice} onClick={() => { if (voice) stopSpeaking(); setVoice(!voice); }}>
                <Icon name="volume" size={15} /><span>Voice</span><b aria-hidden="true">{voice ? "On" : "Off"}</b>
              </button>
            </div>
          ) : <span className="badge">Voice unavailable in this browser</span>}
        </div>
      </section>

      {(phase === "answer" || phase === "review") && q && (
        <div className="sim-grid">
          <div className="sim-main">
            {phase === "answer" && (
              <section className="sim-answer" aria-label="Your answer">
                <div className="sim-answer-head">
                  <b>Your answer</b>
                  <small>{elapsed < 30 ? "Aim for 30 to 90 seconds" : elapsed <= 90 ? "Good length so far" : "Try to wrap up"}</small>
                </div>
                {askConsent && !consent && (
                  <div className="sim-consent">
                    <p>When you answer out loud, {provider.browser} turns your voice into text using {provider.provider}. InterviewMate doesn't save the audio or the text.</p>
                    <div className="sim-row">
                      <button className="btn btn-primary btn-sm" onClick={() => { setConsent(true); setAskConsent(false); stopSpeaking(); listener.current?.start(); }}>OK, answer out loud</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => { setAskConsent(false); setTyping(true); }}>Type instead</button>
                    </div>
                  </div>
                )}
                {typing || !support.speech ? (
                  <textarea className="textarea sim-text" value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Type your answer here, the way you would say it." aria-label="Your answer" />
                ) : (
                  <div className={`sim-live${recording ? " is-on" : ""}`} aria-live="polite">
                    {answer || interim ? <p>{answer} <span className="sim-interim">{interim}</span></p> : <p className="sim-muted">{recording ? "Listening… start speaking." : "Tap Answer out loud and speak, or type instead."}</p>}
                  </div>
                )}
                {micMsg && !recording && mic !== "idle" && <Notice kind="info">{micMsg}</Notice>}
                <div className="sim-row">
                  {support.speech && !typing && (recording
                    ? <button className="btn btn-danger btn-sm" onClick={finishAnswer}><Icon name="stop" size={15} /> Done answering</button>
                    : <button className="btn btn-primary btn-sm" onClick={startRecording}><Icon name="mic" size={15} /> Answer out loud</button>)}
                  {(typing || !support.speech) && <button className="btn btn-primary btn-sm" onClick={finishAnswer} disabled={answer.trim().length < 2}>Done answering</button>}
                  {support.speech && !recording && <button className="btn btn-ghost btn-sm" onClick={() => setTyping(!typing)}>{typing ? "Answer out loud instead" : "Type instead"}</button>}
                  {!recording && <button className="btn btn-text btn-sm" onClick={finishAnswer}>Skip</button>}
                </div>
              </section>
            )}

            {phase === "review" && review && (
              <section className="sim-review" aria-label="Feedback on your answer">
                <div className="sim-answer-head"><b>How it went</b><small>{review.seconds} seconds, {review.words} words{review.wpm ? `, about ${review.wpm} words a minute` : ""}</small></div>
                <ul className="sim-tips">
                  {review.tips.map((tip) => (
                    <li key={tip.text} className={`is-${tip.kind}`}>
                      <Icon name={tip.kind === "good" ? "check" : "info"} size={15} />
                      <span>{tip.text}{taglish && <small lang="tl">{tip.tl}</small>}</span>
                    </li>
                  ))}
                </ul>
                <div className="sim-row">
                  {!last
                    ? <button className="btn btn-primary btn-sm" onClick={() => askQuestion(index + 1)}>Next question <Icon name="arrow" size={15} /></button>
                    : <button className="btn btn-primary btn-sm" onClick={() => setPhase("finished")}>See my summary <Icon name="arrow" size={15} /></button>}
                  <button className="btn btn-ghost btn-sm" onClick={() => askQuestion(index)}><Icon name="refresh" size={15} /> Try this one again</button>
                </div>
              </section>
            )}

            <QuestionHelper key={q.question} question={q.question} profile={profile} personName={sample ? personName : undefined} />
          </div>

          <div className="sim-side">
            <RescueTray />
            {latest && (
              <details className="sim-full">
                <summary>Full answer from {sample ? "the sample profile" : "your profile"} <Icon name="chev" size={16} /></summary>
                <SuggestionCard key={latest.id} item={latest} latest hero={false} onRegenerate={(style) => regenerate(latest.id, style)} />
              </details>
            )}
          </div>
        </div>
      )}

      {phase === "finished" && (
        <section className="card sim-summary fade-in" aria-label="Practice summary">
          <h3>{sample ? "That's the simulator." : "Practice complete."} Well done.</h3>
          <p className="muted">You answered {results.filter((r) => r.review.words > 0).length} of {questions.length} questions. Practise the ones marked below once more, out loud.</p>
          <ol className="sim-summary-list">
            {results.map((r) => {
              const fixes = r.review.tips.filter((t) => t.kind === "fix").length;
              return <li key={r.question}><b>{r.question}</b><small>{r.review.words ? `${r.review.seconds} seconds, ${r.review.words} words. ${fixes ? `${fixes} thing${fixes > 1 ? "s" : ""} to improve.` : "Looks good."}` : "Skipped"}</small></li>;
            })}
          </ol>
          <div className="cta-stack" style={{ marginTop: 16 }}>
            <button className="btn btn-primary" onClick={onLive}><Icon name="mic" size={16} /> Try the live copilot{sample ? " with this sample" : ""}</button>
            {onSetup && <button className="btn btn-ghost" onClick={onSetup}>Set up my own interview</button>}
            <button className="btn btn-text" onClick={restart}>Practise again</button>
          </div>
        </section>
      )}

      {phase === "ready" && (
        <section className="sim-intro">
          <div><Icon name="volume" size={18} /><span><b>Hear the question</b><small>A natural, human-sounding voice reads each question, with captions.</small></span></div>
          <div><Icon name="mic" size={18} /><span><b>Answer your way</b><small>Out loud (speech-to-text) or by typing.</small></span></div>
          <div><Icon name="spark" size={18} /><span><b>Get help and feedback</b><small>What it means, simple lines to say, then tips.</small></span></div>
        </section>
      )}

      <Notice>
        <p><b>This is practice.</b> The questions are scripted. The interviewer's voice is a recording made with an open-source voice model, not a real person{sample ? "" : " (questions built from your job post use your browser's voice)"}. {sample ? "The sample candidate is fictional." : "Answers are built from the profile you reviewed."} For a real call, use the live copilot.</p>
      </Notice>

      <div className="sim-foot">
        <button className="btn btn-text" onClick={() => { listener.current?.stop(); stopSpeaking(); onExit(); }}>← Back</button>
        <button className="btn btn-ghost btn-sm" onClick={() => { listener.current?.stop(); stopSpeaking(); onLive(); }}><Icon name="mic" size={15} /> Open the live copilot</button>
      </div>
    </main>
  );
}
