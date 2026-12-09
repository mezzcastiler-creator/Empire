import { useState } from "react";
import type { NicheGuide } from "../academy/studio-types";
import { CopyButton, Icon } from "./ui";

/** Full 15-part niche guide. Free visitors get the parts the server-free sample includes plus the locked outline. */
export function GuideReader({ guide, isPro, onUpgrade }: { guide: NicheGuide; isPro: boolean; onUpgrade: () => void }) {
  const [open, setOpen] = useState<number>(1);
  const available = new Set(guide.parts.map((part) => part.n));
  return <section className="guide-reader" aria-labelledby={`${guide.id}-title`}>
    <div className="guide-head">
      <span className="academy-kicker">FULL NICHE GUIDE · 15 PARTS</span>
      <h2 id={`${guide.id}-title`}>{guide.title}</h2>
      <p>{guide.summary}</p>
      <span className="guide-count">{guide.parts.length}/15 parts {isPro ? "open" : "free to read"}</span>
    </div>
    <ol className="guide-parts">
      {guide.outline.map((title, index) => {
        const n = index + 1;
        const part = guide.parts.find((item) => item.n === n);
        if (!part || !available.has(n)) return <li key={n} className="guide-part is-locked"><button onClick={onUpgrade}><span className="guide-n"><Icon name="lock" size={13}/></span><span>{title}</span><small>Pro</small></button></li>;
        const isOpen = open === n;
        return <li key={n} className={`guide-part${isOpen ? " is-open" : ""}`}>
          <button aria-expanded={isOpen} onClick={() => setOpen(isOpen ? 0 : n)}><span className="guide-n">{String(n).padStart(2, "0")}</span><span>{part.title}</span><Icon name="chev" size={16}/></button>
          {isOpen && <div className="guide-body">
            <p>{part.body}</p>
            {part.bullets && <ul>{part.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
            {part.block && <div className="guide-block"><span className="academy-kicker">{part.block.label}</span><pre>{part.block.text}</pre><CopyButton text={part.block.text} label="Copy"/></div>}
          </div>}
        </li>;
      })}
    </ol>
    {!isPro && <div className="academy-pro-teaser"><div><span className="academy-kicker">PRO GUIDE</span><b>Parts 4–15 are in Pro.</b><p>Tools and setup, a step-by-step workflow, a fictional client example, checklists, message scripts, interview questions and an original video script with storyboard.</p></div><button className="btn btn-primary" onClick={onUpgrade}>Unlock the full guide <Icon name="lock" size={14}/></button></div>}
  </section>;
}
