import type { CSSProperties } from "react";
import { useTaglish } from "../../lib/lang";
import { Icon } from "../ui";
import { JobArt } from "./Illustrations";

// "New here?" — the 30-second explanation a total beginner needs before anything else on the page:
// what a VA is, four everyday tasks, and the three steps this site walks you through.

const JOBS = [
  { kind: "email", title: "Answer customer emails", text: "Reply politely, solve simple problems, and pass hard ones to the owner.", tl: "Sumasagot ka sa email ng mga customer." },
  { kind: "social", title: "Make social media posts", text: "Design posts in Canva and schedule them on Facebook or Instagram.", tl: "Gumagawa ka ng posts gamit ang Canva." },
  { kind: "calendar", title: "Manage a calendar", text: "Book meetings, send reminders, and keep the owner's day organised.", tl: "Inaayos mo ang schedule at meetings ng client." },
  { kind: "store", title: "Update an online store", text: "Add products, fix prices and photos, and check new orders.", tl: "Nag-a-update ka ng products sa online store." },
] as const;

const HOW = [
  { n: "1", title: "Learn one skill here", text: "Free, short lessons. Start with the one you like.", tl: "Mag-aral ng isang skill, libre." },
  { n: "2", title: "Make sample work", text: "Practice projects become your proof, your portfolio.", tl: "Gumawa ng sample na maipapakita mo." },
  { n: "3", title: "Apply and talk to clients", text: "Ready messages, and a live helper for the interview.", tl: "Mag-apply at humarap sa interview nang handa." },
];

export function VaExplainer({ onRoadmap, onAcademy }: { onRoadmap: () => void; onAcademy: () => void }) {
  const [taglish, setTaglish] = useTaglish();
  return (
    <section className="lx-section va" aria-labelledby="va-title" data-section>
      <div className="va-head" data-rv>
        <div>
          <h2 id="va-title">New here? First, what is a <span className="hl">virtual assistant</span> (VA)?</h2>
        </div>
        <div className="va-def">
          <p>A VA helps a business with computer tasks, <b>from home</b>. You don't need a degree or experience. You need one skill, a laptop (or a phone to start), internet, and proof that you can do the work.</p>
          {taglish && <p className="va-tl" lang="tl"><span>Sa madaling salita</span> Tumutulong ka sa isang negosyo, madalas nasa ibang bansa, gamit ang computer. Sa bahay ka lang, at binabayaran ka nila.</p>}
          <button className="va-lang" aria-pressed={taglish} onClick={() => setTaglish(!taglish)}>
            <span className="va-lang-dot" aria-hidden="true" /> Taglish help {taglish ? "on" : "off"}
          </button>
        </div>
      </div>

      <p className="va-sub" data-rv>What a VA does all day, for example:</p>
      <ul className="va-jobs">
        {JOBS.map((job, i) => (
          <li key={job.kind} className="va-job" data-rv style={{ "--d": `${i * 70}ms` } as CSSProperties}>
            <div className="va-job-art"><JobArt kind={job.kind} /></div>
            <h3>{job.title}</h3>
            <p>{job.text}</p>
            {taglish && <p className="va-job-tl" lang="tl">{job.tl}</p>}
          </li>
        ))}
      </ul>

      <div className="va-how" data-rv>
        <div className="va-how-head">
          <h3>How this site gets you there</h3>
          <p>Three steps. Do them in order and you'll know exactly what to say to your first client.</p>
        </div>
        <ol className="va-how-list">
          {HOW.map((h) => (
            <li key={h.n}>
              <span className="va-how-n" aria-hidden="true">{h.n}</span>
              <div>
                <b>{h.title}</b>
                <small>{h.text}</small>
                {taglish && <small className="va-how-tl" lang="tl">{h.tl}</small>}
              </div>
            </li>
          ))}
        </ol>
        <div className="va-how-cta">
          <button className="lx-btn lx-btn-pearl" onClick={onRoadmap} data-magnet>Open the First Client Roadmap <span className="lx-arrow" aria-hidden="true"><Icon name="arrow" size={15} /></span></button>
          <button className="lx-btn lx-btn-glass" onClick={onAcademy}>Start the free course</button>
        </div>
        <p className="va-honest"><Icon name="info" size={14} /> No website can promise you a client. This one gives you the skill, the proof and the words, so you have a real chance.</p>
      </div>
    </section>
  );
}
