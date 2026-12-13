import { useState, type CSSProperties } from "react";
import { Icon } from "../ui";
import { useTaglish } from "../../lib/lang";

/*
 * "Start here": one guided path for a total beginner, from "what is a VA?" to a practice client
 * interview. Seven steps in order; each opens the real (free) tool. A step gets a check once it has
 * been opened (saved on this device only), so a visitor can see where they left off.
 */
type StepId = "learn" | "niche" | "tools" | "project" | "portfolio" | "apply" | "practise";
const STEP_IDS: readonly string[] = ["learn", "niche", "tools", "project", "portfolio", "apply", "practise"];
const KEY = "im-start-steps";

function loadDone(): StepId[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((x): x is StepId => typeof x === "string" && STEP_IDS.includes(x)) : [];
  } catch { return []; }
}

export function StartHere({ onAcademy, onMicTest, onDemo, onNiche, onToolsDirectory, onMockProject, onPortfolio, onApply }: {
  onAcademy: () => void;
  onMicTest: () => void;
  onDemo: () => void;
  onNiche: () => void;
  onToolsDirectory: () => void;
  onMockProject: () => void;
  onPortfolio: () => void;
  onApply: () => void;
}) {
  const [done, setDone] = useState<StepId[]>(loadDone);
  const [taglish] = useTaglish();

  const steps: { id: StepId; title: string; text: string; tl: string; time: string; cta: string; go: () => void }[] = [
    { id: "learn", title: "Understand what a VA does", text: "A virtual assistant helps a business online: emails, calendars, simple social posts. Read the first free lesson. No sign-up needed.", tl: "Alamin kung ano ang ginagawa ng VA. Basahin ang unang libreng lesson.", time: "5 min", cta: "Open the first lesson", go: onAcademy },
    { id: "niche", title: "Find the kind of work that fits you", text: "Answer six easy questions. You'll see which VA work suits you, like admin, social media or customer support.", tl: "Sagutin ang anim na tanong para makita kung anong VA work ang bagay sa iyo.", time: "3 min", cta: "Find my niche", go: onNiche },
    { id: "tools", title: "Learn the free tools clients use", text: "See the free apps clients expect you to know, like Google Docs and Canva, and what each one is for.", tl: "Kilalanin ang mga libreng app na ginagamit ng clients.", time: "10 min", cta: "See the tools", go: onToolsDirectory },
    { id: "project", title: "Do one practice project", text: "Pick a fictional client brief and make the work, step by step. It's practice, so mistakes are fine.", tl: "Gumawa ng isang practice project para sa isang kunwaring client.", time: "30 min", cta: "Pick a practice project", go: onMockProject },
    { id: "portfolio", title: "Turn it into portfolio proof", text: "Write an honest case study of what you made, so a client can see your work. Only real practice work, no fake clients.", tl: "Gawing portfolio ang practice work mo. Totoo lang, walang pekeng client.", time: "20 min", cta: "Build my portfolio", go: onPortfolio },
    { id: "apply", title: "Apply, one careful step at a time", text: "Follow 14 days of small steps: a clear offer, where to look, tailored applications and polite follow-ups.", tl: "Mag-apply nang paunti-unti, may malinaw na offer at follow-up.", time: "15 min a day", cta: "Start the First Client Sprint", go: onApply },
    { id: "practise", title: "Practise a client interview", text: "A practice interviewer asks common questions. Tap an answer to hear it, or record it in your own voice.", tl: "Mag-practice ng interview. Pindutin ang sagot para marinig, o i-record ang boses mo.", time: "5 min", cta: "Start practice", go: onDemo },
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
        <h2 id="lx-start-title">From zero to your first client interview, <span className="hl">step by step.</span></h2>
        <p>Never worked online before? That's fine. Do these seven steps in order, one at a time. Start the first today; the rest can take a few days. Each one opens the right free page for you.</p>
        {taglish && <p className="lx-start-tl" lang="tl">Bago ka pa lang? Sundan lang ang pitong hakbang na ito, isa-isa.</p>}
      </div>

      <div className="lx-start-progress" role="status">
        <span className="lx-start-bar" aria-hidden="true"><i style={{ width: `${(count / steps.length) * 100}%` }} /></span>
        <span>{count === steps.length ? "All seven opened. Nice work!" : `${count} of ${steps.length} opened`}</span>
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
                {s.id === "practise" && <button type="button" className="lx-start-mic" onClick={onMicTest}>Test your microphone first (1 min)</button>}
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
