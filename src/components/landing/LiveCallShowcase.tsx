import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMotion } from "../../lib/motion";
import { Icon } from "../ui";
import { InterviewerArt, YouArt } from "./Illustrations";
import "./how-it-works.css";

// "How it works": the product shown as a split screen you can watch. Left: what the interviewer sees
// (a video call). Right: the private workspace only the candidate sees. One fictional question plays
// through seven steps. It is an in-page software demo, not a video file: nothing to download, no
// sound, captions on by default, play/pause, and every step can be opened by hand. It plays only
// while on screen, never for reduced motion, and all steps share one fixed-size stage (no layout
// shift). Everything in it is a labelled sample.

export const QUESTION = "Can you tell me about your experience with Canva?";

const RESUME = [
  { id: "S1", text: "Canva: practice projects, 6 months" },
  { id: "S2", text: "Practice project: 12 social posts for a sample bakery" },
  { id: "S3", text: "Content calendar in Google Sheets (practice)" },
] as const;

const ANSWER = [
  { line: "Yes, I use Canva for my practice projects.", src: "S1" },
  { line: "For a sample bakery brand, I designed 12 social media posts.", src: "S2" },
  { line: "I also planned them in a simple content calendar.", src: "S3" },
] as const;

const POLISHED = "Yes, I use Canva a lot. In a practice project for a sample bakery, I designed 12 social media posts and planned them in a simple content calendar. I'd be happy to show you.";

export const STEPS = [
  { k: "Ask", title: "The interviewer asks", text: "A real VA interview question, spoken in English.", cc: "The interviewer asks about Canva. You just listen." },
  { k: "Detect", title: "It recognises the question", text: "The question is written down and its type is named, so you know what kind of answer fits.", cc: "InterviewMate writes the question down: it's about your experience with a tool." },
  { k: "Tagalog", title: "It explains it in Tagalog", text: "If the English is fast or hard, you see what it means in simple Tagalog.", cc: "The meaning in simple Tagalog: they want to know if you've used Canva, and what you made." },
  { k: "Answer", title: "It suggests words from your resume", text: "Three short lines, each built from something on your resume.", cc: "Three short lines, each one taken from the sample resume. Nothing is made up." },
  { k: "Check", title: "It flags what you can't back up", text: "A claim your resume doesn't support is marked, so you stay honest.", cc: "\"Three years with paying clients\" isn't on the resume, so it's flagged. Don't say it." },
  { k: "Polish", title: "It makes it sound natural", text: "The same facts, said in a natural, professional way.", cc: "The same facts, in one natural answer you can say out loud." },
  { k: "Practise", title: "You practise and improve", text: "Say it in the interview coach and get a score and one thing to fix.", cc: "Practise the answer and get one clear thing to improve. Scores are coaching estimates." },
] as const;

const STEP_MS = 4800;

function Bars({ on, n = 5 }: { on: boolean; n?: number }) {
  return (
    <span className={`hw-bars${on ? " is-on" : ""}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
    </span>
  );
}

function Typed({ text, run }: { text: string; run: boolean }) {
  const [n, setN] = useState(run ? 0 : text.length);
  useEffect(() => {
    if (!run) { setN(text.length); return; }
    setN(0);
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 32);
    return () => window.clearInterval(id);
  }, [text, run]);
  return <>{text.slice(0, n)}{run && n < text.length && <span className="hw-caret" aria-hidden="true" />}</>;
}

/** The workspace for one step. All seven are rendered in the same grid cell, so the stage never changes size. */
function Scene({ i }: { i: number }) {
  switch (i) {
    case 0: return <>
      <span className="hw-pill hw-pill-aqua"><Icon name="mic" size={12} /> Listening</span>
      <p className="hw-big hw-muted">Waiting for the question…</p>
      <p className="hw-note">You don't type anything. The interviewer talks; InterviewMate listens with your permission.</p>
    </>;
    case 1: return <>
      <span className="hw-pill hw-pill-aqua"><Icon name="check" size={12} /> Question detected</span>
      <p className="hw-big">“{QUESTION}”</p>
      <p className="hw-note">Type: <b>your experience with a tool</b>. A short, true example works best.</p>
    </>;
    case 2: return <>
      <span className="hw-pill hw-pill-gold">What they're asking</span>
      <p className="hw-big">They want to know if you have used Canva, and what you made with it.</p>
      <p className="hw-tl" lang="tl">Tinatanong niya kung nagamit mo na ang Canva, at ano na ang nagawa mo gamit ito.</p>
      <p className="hw-words"><span><b>experience</b> karanasan</span><span><b>tell me about</b> ikuwento mo</span></p>
    </>;
    case 3: return <>
      <span className="hw-pill"><Icon name="file" size={12} /> From your resume</span>
      <ul className="hw-resume">{RESUME.map((r) => <li key={r.id}><b>{r.id}</b>{r.text}</li>)}</ul>
      <ol className="hw-lines">{ANSWER.map((a) => <li key={a.line}>{a.line} <b className="hw-src">{a.src}</b></li>)}</ol>
    </>;
    case 4: return <>
      <span className="hw-pill hw-pill-green"><Icon name="shield" size={12} /> 3 of 3 suggested lines backed</span>
      <div className="hw-flag" role="note">
        <p className="hw-flag-line"><Icon name="alert" size={14} /> “I've designed for paying clients for three years.”</p>
        <p className="hw-flag-why"><b>Not on your resume.</b> Your Canva work is practice. Say “practice project”, and it's still a strong answer.</p>
      </div>
      <p className="hw-note">Every suggested line shows the resume item it came from (S1, S2, S3).</p>
    </>;
    case 5: return <>
      <span className="hw-pill"><Icon name="spark" size={12} /> Natural and professional</span>
      <p className="hw-before"><small>Before</small>“Yes. Canva. I make posts. I know it.”</p>
      <p className="hw-after"><small>Say this</small>“{POLISHED}”</p>
    </>;
    default: return <>
      <span className="hw-pill hw-pill-green"><Icon name="chart" size={12} /> Practice feedback</span>
      <div className="hw-score"><b>74</b><span>/100<small>coaching estimate, not a hiring promise</small></span></div>
      <ul className="hw-checks">
        <li className="is-ok"><Icon name="check" size={13} /> Answers the question</li>
        <li className="is-ok"><Icon name="check" size={13} /> Clear and simple</li>
        <li className="is-fix"><Icon name="arrow" size={13} /> Add a result: “The posts were ready two days early.”</li>
      </ul>
    </>;
  }
}

export function LiveCallShowcase({ onDemo, onPractise, onMicTest, playSignal = 0 }: {
  onDemo: () => void;
  onPractise: () => void;
  onMicTest: () => void;
  /** Goes up by one each time "Watch how it works" is pressed: restart from step 1. */
  playSignal?: number;
}) {
  const motion = useMotion();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(motion !== "reduced");
  const [inView, setInView] = useState(false);
  const [captions, setCaptions] = useState(true);
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (motion === "reduced") setPlaying(false); }, [motion]);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playSignal) return;
    setStep(0);
    setPlaying(motion !== "reduced");
    root.current?.scrollIntoView({ behavior: motion === "reduced" ? "auto" : "smooth", block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, [playSignal, motion]);

  const running = playing && inView;
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [running, step]);

  const pick = (i: number) => { setStep(i); setPlaying(false); };
  const asking = step === 0;
  const answering = step >= 5;

  return (
    <section ref={root} id="how-it-works" className="hw" aria-labelledby="hw-title" data-section>
      <header className="hw-head">
        <p className="hw-kicker">How it works · a sample interview</p>
        <h2 id="hw-title" ref={heading} tabIndex={-1}>See it help you answer, <span className="hl">step by step.</span></h2>
        <p className="hw-lede">On the left, what the interviewer sees. On the right, your private InterviewMate workspace. Only you see it.</p>
      </header>

      <div className="hw-stage">
        <div className="hw-call" aria-label="The interviewer's view: a video call (sample)">
          <div className="hw-call-bar">
            <span className="hw-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="hw-call-title"><span className="hw-rec" aria-hidden="true" /> Video call</span>
            <span className="hw-sample">Sample · fictional</span>
          </div>
          <div className="hw-screen">
            <figure className={`hw-tile hw-tile-them${asking ? " is-speaking" : ""}`}>
              <InterviewerArt className="hw-art" />
              <figcaption><span>Interviewer</span>{asking ? <em><Bars on /> speaking</em> : <em className="is-quiet">listening</em>}</figcaption>
            </figure>
            <figure className={`hw-tile hw-tile-you${answering ? " is-speaking" : ""}`}>
              <YouArt className="hw-art" />
              <figcaption><span>You</span>{answering && <em><Bars on n={4} /></em>}</figcaption>
            </figure>
          </div>
          {/* Both lines share one cell, so the call never changes height. */}
          <p className="hw-transcript">
            <span className={answering ? "" : "is-on"} aria-hidden={answering}><b>Interviewer:</b> “{asking ? <Typed text={QUESTION} run={running} /> : QUESTION}”</span>
            <span className={answering ? "is-on" : ""} aria-hidden={!answering}><b>You:</b> “{POLISHED}”</span>
          </p>
        </div>

        <div className="hw-desk">
          <div className="hw-desk-head">
            <span className="hw-brand"><Icon name="spark" size={13} /> InterviewMate</span>
            <span className="hw-private"><Icon name="lock" size={12} /> Only you see this</span>
          </div>
          <div id="hw-panel" role="tabpanel" aria-labelledby={`hw-tab-${step}`} className="hw-scenes" aria-live={running ? "off" : "polite"}>
            {STEPS.map((s, i) => (
              <div key={s.k} className={`hw-scene${i === step ? " is-on" : ""}`} aria-hidden={i !== step} inert={i !== step ? true : undefined}>
                <Scene i={i} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="hw-controls">
        <button className="hw-play" type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the sample" : "Play the sample"} aria-pressed={playing}>
          <Icon name={playing ? "pause" : "play"} size={14} /> <span>{playing ? "Pause" : "Play"}</span>
        </button>
        <div className="hw-steps" role="tablist" aria-label="Steps of the sample">
          {STEPS.map((s, i) => (
            <button
              key={s.k}
              type="button"
              role="tab"
              id={`hw-tab-${i}`}
              aria-selected={step === i}
              aria-controls="hw-panel"
              className={`hw-step${step === i ? " is-on" : ""}${i < step ? " is-done" : ""}`}
              onClick={() => pick(i)}
            >
              <span className="hw-step-n">{i + 1}</span>
              <span className="hw-step-k">{s.k}</span>
              {step === i && running && <span key={`run-${step}`} className="hw-step-bar" style={{ "--ms": `${STEP_MS}ms` } as CSSProperties} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <button className="hw-cc" type="button" onClick={() => setCaptions((c) => !c)} aria-pressed={captions} aria-label={captions ? "Hide captions" : "Show captions"}>CC</button>
      </div>

      <p className="hw-caption" hidden={!captions}>
        <b>{step + 1}. {STEPS[step].title}.</b> {STEPS[step].cc}
      </p>

      <div className="hw-actions">
        <button className="lx-btn lx-btn-pearl" onClick={onPractise} data-magnet>Practise an interview <span className="lx-arrow" aria-hidden="true"><Icon name="arrow" size={15} /></span></button>
        <button className="lx-btn lx-btn-glass" onClick={onDemo}><Icon name="play" size={15} /> Try the live helper demo</button>
        <button className="hw-link" onClick={onMicTest}><Icon name="mic" size={14} /> Test my microphone</button>
      </div>
      <p className="hw-fine">The live helper hears your microphone, or a shared browser tab with sound on a laptop (Chrome or Edge). A phone browser can't hear another app such as Zoom. Use it to prepare and practise; follow each interview's own rules.</p>
    </section>
  );
}
