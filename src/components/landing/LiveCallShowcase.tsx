import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMotion } from "../../lib/motion";
import { useTaglish } from "../../lib/lang";
import { Icon } from "../ui";
import { InterviewerArt, YouArt } from "./Illustrations";

// The live interview coach, shown as a call you can watch. It plays one fictional question through
// the four things the coach does, and it is a normal section (no scroll pinning), so nothing overlaps
// on a phone. Auto-play runs only while the section is on screen, pauses on any tap, and stays off
// for reduced motion.

const QUESTION = "Can you tell me about your experience with Canva?";

const STEPS = [
  { k: "Hear", title: "It hears the question", text: "It notices when the interviewer is talking and writes down the question for you." },
  { k: "Tagalog", title: "It explains it in Tagalog", text: "If the English is fast or hard, you see what the question means in simple Tagalog." },
  { k: "Answer", title: "It gives you simple words", text: "Three short lines in easy English, made only from your real skills and practice work." },
  { k: "Check", title: "It checks every line", text: "Each line is matched to your profile. Anything it can't back up is flagged, so you stay honest." },
] as const;

const STEP_MS = 5200;

function Bars({ on, n = 5 }: { on: boolean; n?: number }) {
  return (
    <span className={`lc-bars${on ? " is-on" : ""}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
    </span>
  );
}

function Typed({ text, run }: { text: string; run: boolean }) {
  const [n, setN] = useState(run ? 0 : text.length);
  useEffect(() => {
    if (!run) { setN(text.length); return; }
    setN(0);
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 34);
    return () => window.clearInterval(id);
  }, [text, run]);
  return <>{text.slice(0, n)}<span className="lc-caret" aria-hidden="true" /></>;
}

export function LiveCallShowcase({ onDemo, onMicTest }: { onDemo: () => void; onMicTest: () => void }) {
  const motion = useMotion();
  const [taglish] = useTaglish();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(motion !== "reduced");
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLElement>(null);

  useEffect(() => { if (motion === "reduced") setPlaying(false); }, [motion]);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = playing && inView;
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [running, step]);

  const pick = (i: number) => { setStep(i); setPlaying(false); };
  const speaking = step === 0;
  const answering = step === 2;

  return (
    <section ref={root} className="lc" aria-labelledby="lc-title" data-section>
      <div className="lc-aura" aria-hidden="true"><i /><i /><i /></div>
      <div className="lc-copy">
        <h2 id="lc-title">Your coach, <span className="hl">live</span> on the call.</h2>
        <p className="lc-lede">
          When the interviewer speaks, InterviewMate shows you the question, what it means, and simple words you can say back.
          {taglish && <span className="lc-tl" lang="tl"> Kahit hindi ka magaling sa English, may sasabihin ka.</span>}
        </p>

        <div className="lc-steps" role="tablist" aria-label="What the coach does">
          {STEPS.map((s, i) => (
            <button
              key={s.k}
              role="tab"
              id={`lc-tab-${i}`}
              aria-selected={step === i}
              aria-controls="lc-panel"
              className={`lc-step${step === i ? " is-on" : ""}`}
              onClick={() => pick(i)}
            >
              <span className="lc-step-n">{String(i + 1).padStart(2, "0")}</span>
              <span className="lc-step-k">{s.k}</span>
              <span className="lc-step-body"><b>{s.title}</b><small>{s.text}</small></span>
              {step === i && running && <span key={`run-${step}`} className="lc-step-bar" style={{ "--ms": `${STEP_MS}ms` } as CSSProperties} aria-hidden="true" />}
            </button>
          ))}
        </div>
        <p className="lc-now" aria-hidden="true"><b>{STEPS[step].title}.</b> {STEPS[step].text}</p>

        <div className="lc-actions">
          <button className="lx-btn lx-btn-pearl" onClick={onDemo} data-magnet>Practise a live interview <span className="lx-arrow" aria-hidden="true"><Icon name="arrow" size={15} /></span></button>
          <button className="lx-btn lx-btn-glass" onClick={onMicTest}><Icon name="mic" size={15} /> Test my microphone</button>
        </div>
      </div>

      <div className="lc-stage">
        <div className="lc-window">
          <div className="lc-bar">
            <span className="lc-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="lc-bar-title"><span className="lc-rec" aria-hidden="true" /> Video call</span>
            <span className="lc-sample">Fictional sample</span>
          </div>
          <div className="lc-tiles">
            <figure className={`lc-tile${speaking ? " is-speaking" : ""}`}>
              <InterviewerArt className="lc-art" />
              <figcaption><span>Interviewer</span>{speaking ? <em><Bars on /> speaking</em> : <em className="is-quiet">listening</em>}</figcaption>
            </figure>
            <figure className={`lc-tile lc-tile-you${answering ? " is-speaking" : ""}`}>
              <YouArt className="lc-art" />
              <figcaption><span>You</span>{answering ? <em><Bars on /> speaking</em> : <em className="is-quiet">listening</em>}</figcaption>
            </figure>
          </div>
          <p className="lc-caption"><b>Interviewer:</b> <span>“{step === 0 ? <Typed text={QUESTION} run={running} /> : QUESTION}”</span></p>
        </div>

        <div id="lc-panel" role="tabpanel" aria-labelledby={`lc-tab-${step}`} className="lc-coach" aria-live="polite">
          <div className="lc-coach-head">
            <span className="lc-coach-brand"><Icon name="spark" size={13} /> InterviewMate</span>
            <button className="lc-play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the sample" : "Play the sample"}>
              <Icon name={playing ? "pause" : "play"} size={12} /> {playing ? "Pause" : "Play"}
            </button>
          </div>
          <div className="lc-coach-body" key={step}>
            {step === 0 && <>
              <span className="lc-pill lc-pill-aqua"><Icon name="mic" size={12} /> Question detected</span>
              <p className="lc-big">“{QUESTION}”</p>
              <p className="lc-note">The interviewer is talking. You just listen; no typing.</p>
            </>}
            {step === 1 && <>
              <span className="lc-pill lc-pill-gold">What they're asking</span>
              <p className="lc-big">“They want to know if you have used Canva, and what you made with it.”</p>
              {taglish && <p className="lc-tl" lang="tl">Tinatanong niya kung may karanasan ka na sa Canva, at ano na ang nagawa mo.</p>}
              <p className="lc-note">Question type: <b>your experience</b>. Practice projects count, as long as you say they're practice.</p>
            </>}
            {step === 2 && <>
              <span className="lc-pill"><Icon name="volume" size={12} /> Say this in simple English</span>
              <ol className="lc-lines">
                <li>Yes, I use Canva for my practice projects.</li>
                <li>I made 12 social media posts for a sample bakery brand.</li>
                <li>I can share my portfolio with you.</li>
              </ol>
              <p className="lc-note">Speak slowly. Pause after each line.</p>
            </>}
            {step === 3 && <>
              <span className="lc-pill lc-pill-green"><Icon name="shield" size={12} /> 2 of 2 claims backed</span>
              <p className="lc-src"><b>S1</b> Practice project: bakery social posts (portfolio)</p>
              <p className="lc-note"><b>Stuck?</b> Say: “That's a great question. Let me think for a moment.”{taglish && <span lang="tl"> (Para may oras kang mag-isip.)</span>}</p>
            </>}
          </div>
        </div>
      </div>
    </section>
  );
}
