import { useState, type CSSProperties } from "react";
import { Icon } from "../ui";
import { useTaglish } from "../../lib/lang";

/*
 * "Start here": the first five things a total beginner should do, in order.
 * Each step opens the real tool. A step gets a check once it has been opened
 * (saved on this device only), so a visitor can see where they left off.
 */
type StepId = "learn" | "mic" | "practise" | "niche" | "plan";
const KEY = "im-start-steps";

function loadDone(): StepId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((x): x is StepId => typeof x === "string") : [];
  } catch { return []; }
}

export function StartHere({ onAcademy, onMicTest, onDemo, onNiche, onRoadmap }: {
  onAcademy: () => void;
  onMicTest: () => void;
  onDemo: () => void;
  onNiche: () => void;
  onRoadmap: () => void;
}) {
  const [done, setDone] = useState<StepId[]>(loadDone);
  const [taglish] = useTaglish();

  const steps: { id: StepId; title: string; text: string; tl: string; time: string; cta: string; go: () => void }[] = [
    { id: "learn", title: "Learn what a VA does", text: "A virtual assistant helps a business online: emails, calendars, simple social posts. Read the first free lesson. No sign-up needed.", tl: "Basahin ang unang libreng lesson. Walang sign-up.", time: "5 min", cta: "Open the first lesson", go: onAcademy },
    { id: "niche", title: "Pick the kind of work you like", text: "Answer six easy questions. You'll see which VA work fits you best, like admin, social media or customer support.", tl: "Sagutin ang anim na tanong para makita kung anong VA work ang bagay sa iyo.", time: "3 min", cta: "Find my niche", go: onNiche },
    { id: "mic", title: "Check your microphone", text: "Interviews happen on video calls. Make sure the site can hear you clearly before you practise.", tl: "Siguraduhing naririnig ka bago mag-practice.", time: "1 min", cta: "Test my mic", go: onMicTest },
    { id: "practise", title: "Practise a short interview", text: "A practice interviewer asks common questions. Tap an answer to hear it, or record it in your own voice.", tl: "May practice interviewer. Pindutin ang sagot para marinig, o i-record ang sarili mong boses.", time: "5 min", cta: "Start practice", go: onDemo },
    { id: "plan", title: "Make your first-client plan", text: "Ten plain steps from zero to your first talk with a real client. Go at your own pace.", tl: "Sampung simpleng hakbang papunta sa unang client.", time: "5 min", cta: "See my plan", go: onRoadmap },
  ];

  const open = (id: StepId, go: () => void) => {
    const next = done.includes(id) ? done : [...done, id];
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: progress just isn't kept */ }
    go();
  };
  const count = steps.filter((s) => done.includes(s.id)).length;
  const nextId = steps.find((s) => !done.includes(s.id))?.id;

  return (
    <section id="start" className="lx-section lx-start" aria-labelledby="lx-start-title" data-section>
      <div className="lx-head" data-rv>
        <p className="lx-kicker">New here? Start here</p>
        <h2 id="lx-start-title">Your first 20 minutes, <span className="hl">step by step.</span></h2>
        <p>Never worked online before? That's fine. Do these five steps in order. Each one opens the right page for you.</p>
        {taglish && <p className="lx-start-tl" lang="tl">Bago ka pa lang? Sundan lang ang limang hakbang na ito, isa-isa.</p>}
      </div>

      <div className="lx-start-progress" role="status">
        <span className="lx-start-bar" aria-hidden="true"><i style={{ width: `${(count / steps.length) * 100}%` }} /></span>
        <span>{count === steps.length ? "All five done. Nice work!" : `${count} of ${steps.length} opened`}</span>
      </div>

      <ol className="lx-start-list">
        {steps.map((s, i) => {
          const isDone = done.includes(s.id);
          return (
            <li key={s.id} className={`lx-start-step${isDone ? " is-done" : ""}${s.id === nextId ? " is-next" : ""}`} style={{ "--i": i, "--d": `${i * 90}ms` } as CSSProperties} data-rv>
              <span className="lx-start-n" aria-hidden="true">{isDone ? <Icon name="check" size={16} /> : i + 1}</span>
              <div className="lx-start-copy">
                <h3>{s.title} <small>{s.time}</small></h3>
                <p>{s.text}</p>
                {taglish && <p className="lx-start-tl" lang="tl">{s.tl}</p>}
              </div>
              <button type="button" className={`lx-btn ${s.id === nextId ? "lx-btn-pearl" : "lx-btn-glass"} lx-start-go`} onClick={() => open(s.id, s.go)}>
                {s.cta}<span className="sr-only">{isDone ? " (opened before)" : ""}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <dl className="lx-words" data-rv>
        <div><dt>VA</dt><dd>Virtual assistant: someone who helps a business from home, online.</dd></div>
        <div><dt>Client</dt><dd>The person or business that pays you for the work.</dd></div>
        <div><dt>Niche</dt><dd>The kind of work you focus on, like admin or social media.</dd></div>
        <div><dt>Portfolio</dt><dd>Sample work that shows a client what you can do.</dd></div>
      </dl>
    </section>
  );
}
