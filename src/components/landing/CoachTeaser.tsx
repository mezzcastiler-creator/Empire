import type { CSSProperties } from "react";
import { useTaglish } from "../../lib/lang";
import { Icon } from "../ui";
import "./coach-teaser.css";

// The interview coach on the landing page: what it does, and one clearly labelled example of the
// feedback layout. The example is a sample, not AI output, and says so.

const POINTS = [
  { icon: "briefcase", title: "Questions for your role", text: "8 VA roles, 5 question types and 3 levels. Pick one and answer by typing or speaking.", tl: "Pumili ng role, sagutin gamit ang boses o type." },
  { icon: "spark", title: "Feedback on your real words", text: "What you did well, what to fix, why it matters and how, quoting your own answer.", tl: "Ang feedback ay galing mismo sa sagot mo." },
  { icon: "book", title: "12 short lessons", text: "STAR answers, \"Tell me about yourself\", nerves, salary questions, and what to do after.", tl: "12 maikling aralin na may practice." },
  { icon: "chart", title: "See yourself improve", text: "Scores for each skill, your strongest and weakest areas, and what to practise next.", tl: "Makikita mo kung saan ka gumagaling." },
] as const;

export function CoachTeaser({ onCoach }: { onCoach: (tab?: "practice" | "learn" | "progress") => void }) {
  const [taglish] = useTaglish();
  return (
    <section className="lx-section ct" aria-labelledby="ct-title" data-section>
      <div className="ct-copy" data-rv>
        <p className="ct-kicker"><Icon name="mic" size={15} /> Interview coach</p>
        <h2 id="ct-title">Practise the interview. <span className="hl">Get feedback on what you actually said.</span></h2>
        <p className="ct-lead">
          Answer real VA interview questions, then see exactly which part of your answer worked and which part to change, with a stronger version to learn from.
        </p>
        {taglish && <p className="ct-tl" lang="tl">Mag-practice ng interview. Sasabihin namin kung ano ang maganda sa sagot mo at paano pa ito gagaling.</p>}
        <ul className="ct-points">
          {POINTS.map((p, i) => (
            <li key={p.title} style={{ "--d": `${i * 70}ms` } as CSSProperties}>
              <span className="ct-ico" aria-hidden="true"><Icon name={p.icon} size={18} /></span>
              <div>
                <b>{p.title}</b>
                <small>{p.text}</small>
                {taglish && <small className="ct-tl-sm" lang="tl">{p.tl}</small>}
              </div>
            </li>
          ))}
        </ul>
        <div className="ct-actions">
          <button className="ct-btn ct-btn-main" onClick={() => onCoach("practice")}>Start a practice interview <Icon name="arrow" size={16} /></button>
          <button className="ct-btn ct-btn-soft" onClick={() => onCoach("learn")}><Icon name="book" size={16} /> Open the 12 lessons</button>
        </div>
        <p className="ct-note">Free to start. Quick checks run on your device. For AI feedback, contact details are removed from your answer before it is sent.</p>
      </div>

      <figure className="ct-sample" data-rv aria-label="Example of the feedback layout">
        <figcaption className="ct-sample-tag">Example layout, not a real result</figcaption>
        <div className="ct-card">
          <p className="ct-q"><span>Behavioral · Customer Support</span>Tell me about a time you handled an upset customer.</p>
          <div className="ct-score">
            <div className="ct-ring" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" /><circle cx="32" cy="32" r="27" className="ct-ring-fill" /></svg><b>72</b></div>
            <div>
              <b>Good</b>
              <small>Clear story. The result needs a number.</small>
            </div>
          </div>
          <ul className="ct-bars" aria-hidden="true">
            {[["Relevance", 84], ["Structure", 70], ["Clarity", 76], ["Confidence", 62], ["Grammar", 68]].map(([k, v]) => (
              <li key={k}><span>{k}</span><i><em style={{ width: `${v}%` }} /></i></li>
            ))}
          </ul>
          <div className="ct-fb ct-fb-good">
            <b><Icon name="check" size={14} /> You did well</b>
            <p>You named the action: <q>I apologised and checked the order history</q>.</p>
          </div>
          <div className="ct-fb ct-fb-fix">
            <b><Icon name="refresh" size={14} /> Improve</b>
            <p><q>it went okay in the end</q> is vague. Say what changed, e.g. "she rated us 5 stars".</p>
          </div>
        </div>
      </figure>
    </section>
  );
}
