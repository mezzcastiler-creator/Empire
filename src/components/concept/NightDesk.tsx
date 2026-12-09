import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Elevator, Phone, Settle } from "@lucasmarkes/hairline/react";
import { ACADEMY_COUNTS } from "../../academy/counts";
import { useMotion } from "../../lib/motion";
import { Icon } from "../ui";
import { Pearl } from "../landing/Pearl";
import "./nightdesk.css";

// Concept for review, not yet the live home page.
// Direction (unslop): Product: teaches Filipino beginners one VA service, helps them build proof and backs
// them up in their first client call. Character: steady, exact, quietly proud. World: the night-shift
// desk, laptop light and a call with a client abroad. Moments: the copilot answer that points at your own
// proof, and three Hairline line figures that answer the pointer. Signature: proof keycaps, S1 and S2.
// Variant "b" keeps the real-time pearl in the hero and moves the copilot answer down to its section.

export type ConceptVariant = "a" | "b";

const MILESTONES = [
  { tag: "Discover", title: "Choose one service", text: "Find a VA niche that matches your interests, strengths and the work you are willing to practise." },
  { tag: "Practise", title: "Learn the real workflow", text: "See which tools to open, what each one does, which buttons matter and how to check your own work." },
  { tag: "Prove", title: "Create honest proof", text: "Finish guided practice tasks and turn the best outputs into a portfolio you can show with confidence." },
  { tag: "Connect", title: "Approach clients", text: "Prepare your offer, applications, discovery-call answers, pricing questions and a follow-up routine." },
];

const NICHES = [
  { title: "Graphic Design VA", sub: "Social posts, flyers, brand kits", tools: "Canva, Adobe Express" },
  { title: "Social Media Manager", sub: "Calendars, publishing, reports", tools: "Meta Business Suite, Canva" },
  { title: "E-commerce VA", sub: "Listings, orders, inventory", tools: "Shopify, Google Sheets" },
  { title: "Video Editing VA", sub: "Reels, captions, short edits", tools: "CapCut, DaVinci Resolve" },
  { title: "Executive Assistant", sub: "Inbox, calendar, meetings", tools: "Google Workspace, Notion" },
  { title: "Lead Generation VA", sub: "Research, CRM, outreach", tools: "HubSpot, Sheets" },
  { title: "Customer Support VA", sub: "Tickets, replies, escalation", tools: "Gmail, helpdesk" },
  { title: "Podcast & YouTube VA", sub: "Show notes, uploads, assets", tools: "Drive, Docs, Canva" },
  { title: "Recruitment VA", sub: "Applicants and scheduling", tools: "Sheets, Calendar" },
  { title: "Travel & Concierge VA", sub: "Itineraries and bookings", tools: "Calendar, Sheets" },
  { title: "Online Course VA", sub: "Lesson QA, learner support", tools: "Drive, LMS" },
  { title: "Project Coordination VA", sub: "Boards, SOPs, reporting", tools: "Trello, Sheets" },
];

const STEPS = [
  { k: "Listen", title: "It hears the question", text: "While the client talks, InterviewMate picks out the question, so you never have to type it mid-call." },
  { k: "Draft", title: "It answers from your proof", text: "Suggestions are built only from your own background: your skills, practice projects and portfolio work." },
  { k: "Check", title: "It checks every claim", text: "Each line is matched to a source in your profile. Anything it can't back up is flagged, not said." },
];

// Sample rows for the fictional practice store in the hero.
const LISTINGS = [
  { name: "Linen tote bag", price: "₱890", variants: "4 variants", live: true },
  { name: "Ceramic mug, 350 ml", price: "₱420", variants: "2 variants", live: true },
  { name: "Desk lamp, warm white", price: "₱1,250", variants: "1 variant", live: false },
];

// The phone figure's layers, read as the copilot's three steps.
const LAYER_STEP: Record<string, number> = { glass: 0, board: 1, battery: 2 };

const FLOORS: Record<string, number> = { ground: 0, "floor 1": 1, "floor 2": 2, "floor 3": 3 };

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Key({ children, hot = false }: { children: string; hot?: boolean }) {
  return <kbd className={`nd-key${hot ? " is-hot" : ""}`}>{children}</kbd>;
}

// The product moment: one copilot answer, with each claim pointing at the proof it came from.
function CopilotPanel({ compact = false }: { compact?: boolean }) {
  return (
    <figure className={`nd-panel${compact ? " is-compact" : ""}`} aria-label="Sample copilot answer, fictional">
      <div className="nd-panel-head">
        <span className="nd-live"><i aria-hidden="true" />Listening</span>
        <span className="nd-panel-meta">Fictional sample</span>
      </div>
      <div className="nd-q">
        <span className="nd-who">Client</span>
        <p>Have you handled product listings before?</p>
      </div>
      <div className="nd-a">
        <span className="nd-who">Suggested answer</span>
        <p>
          Yes, in practice. I built a small Shopify store for my portfolio, with titles, photos, variants and
          descriptions <Key hot>S2</Key>. Before a listing goes live I check it against a QA list <Key>S1</Key>.
        </p>
      </div>
      <div className="nd-check">
        <Icon name="check" size={16} />
        <span>2 of 2 claims backed by your profile</span>
      </div>
      {!compact && (
        <ul className="nd-sources" aria-label="Sources">
          <li><Key>S1</Key><span>Listing QA checklist</span><em>Academy template</em></li>
          <li><Key>S2</Key><span>Practice store project</span><em>Your portfolio</em></li>
        </ul>
      )}
      <p className="nd-next">Likely follow-up: How do you handle missing product details?</p>
    </figure>
  );
}

export function NightDesk({
  variant,
  onDemo,
  onAcademy,
  onMicTest,
  onPlans,
}: {
  variant: ConceptVariant;
  onDemo: () => void;
  onAcademy: () => void;
  onMicTest: () => void;
  onPlans: () => void;
}) {
  const motion = useMotion();
  const play = motion !== "reduced";
  const [floor, setFloor] = useState(0);
  const [layer, setLayer] = useState(-1);
  const [settled, setSettled] = useState("");
  const heroScroll = useRef<((p: number) => void) | null>(null);
  const root = useRef<HTMLDivElement>(null);

  // The concept's two families, loaded only here while it is under review.
  useEffect(() => {
    const id = "nd-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..600&family=Instrument+Serif&display=swap";
    document.head.appendChild(link);
  }, []);

  // One entrance: content fades and rises once as it reaches the viewport.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-rise]");
    if (motion === "reduced" || !("IntersectionObserver" in window)) {
      items.forEach((n) => { n.dataset.in = ""; });
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = ""; io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    items.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [motion]);

  const facts = [
    { n: String(ACADEMY_COUNTS.paths), label: "Learning paths" },
    { n: String(ACADEMY_COUNTS.lessons), label: "Original lessons" },
    { n: String(ACADEMY_COUNTS.templates), label: "Work templates" },
    { n: "₱0", label: "To start learning" },
  ];

  return (
    <div className={`nd nd-js nd-v-${variant}`} ref={root}>
      <section className="nd-hero" aria-labelledby="nd-title">
        <div className="nd-wrap nd-hero-grid">
          <div className="nd-hero-copy" data-rise>
            <h1 id="nd-title">From beginner to client-ready</h1>
            <p className="nd-lede">
              Learn one VA service step by step, build honest proof of your work, and walk into your first client call ready.
            </p>
            <div className="nd-actions">
              <button className="nd-btn nd-btn-primary" onClick={onAcademy}>Start learning free <Arrow /></button>
              <button className="nd-btn nd-btn-quiet" onClick={onDemo}><Icon name="play" size={16} /> Try the interview demo</button>
            </div>
          </div>
          <div className="nd-hero-visual" data-rise style={{ "--delay": "120ms" } as CSSProperties}>
            {variant === "a" ? (
              <div className="nd-stage">
                <div className="nd-proof-card" aria-hidden="true">
                  <span className="nd-proof-tag"><Key hot>S2</Key> Practice store project</span>
                  <ul className="nd-proof-rows">
                    {LISTINGS.map((l) => (
                      <li key={l.name}>
                        <span>{l.name}</span>
                        <span>{l.price}</span>
                        <span>{l.variants}</span>
                        <span className={l.live ? "is-live" : ""}>{l.live ? "Live" : "Draft"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <CopilotPanel />
              </div>
            ) : (
              <div className="nd-pearl-stage">
                <Pearl scrollRef={heroScroll} tone="warm" />
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="nd-facts" aria-label="Inside the VA Academy">
        <dl className="nd-wrap nd-facts-row">
          {facts.map((f) => (
            <div key={f.label} data-rise>
              <dt>{f.label}</dt>
              <dd>{f.n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="nd-statement" aria-label="Why InterviewMate">
        <div className="nd-wrap">
          <p className="nd-quote" data-rise>
            You don't need experience to start. You need one useful skill, honest proof that you can do it, and the words to explain it to your first client.
          </p>
          <p className="nd-quote-sub" data-rise>Original lessons, practice projects and interview prep, made for beginners. No invented client history.</p>
        </div>
      </section>

      <section className="nd-section nd-copilot" aria-labelledby="nd-copilot-title">
        <div className="nd-wrap nd-split">
          <div className="nd-split-visual" data-rise>
            {variant === "a" ? (
              <figure className="nd-figure">
                <Phone intensity={0.7} play={play} theme="dark" label="A phone drawn in layers, opening as the pointer moves" onRead={(t) => setLayer(t in LAYER_STEP ? LAYER_STEP[t] : -1)} />
                <figcaption>{layer >= 0 ? <>Now: <span>{STEPS[layer].k}</span></> : "Point at the layers"}</figcaption>
              </figure>
            ) : (
              <CopilotPanel compact />
            )}
          </div>
          <div className="nd-split-copy">
            <h2 id="nd-copilot-title" data-rise>Your coach, live on the call</h2>
            <p className="nd-body" data-rise>A free interview coach is included. It listens with you, drafts from your own background and checks before you speak.</p>
            <ol className="nd-steps">
              {STEPS.map((s, i) => (
                <li key={s.k} className={variant === "a" && layer === i ? "is-on" : ""} data-rise style={{ "--delay": `${i * 60}ms` } as CSSProperties}>
                  <span className="nd-step-k">{s.k}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="nd-section nd-road" aria-labelledby="nd-road-title">
        <div className="nd-wrap nd-split nd-split-flip">
          <div className="nd-split-copy">
            <h2 id="nd-road-title" data-rise>Four steps, one direction</h2>
            <p className="nd-body" data-rise>Each step ends with something you can show. Point at a floor to see where it fits.</p>
            <ol className="nd-milestones">
              {MILESTONES.map((m, i) => (
                <li key={m.tag} className={floor === i ? "is-on" : ""} data-rise style={{ "--delay": `${i * 60}ms` } as CSSProperties}>
                  <span className="nd-mile-n">0{i + 1}</span>
                  <div>
                    <span className="nd-mile-tag">{m.tag}</span>
                    <h3>{m.title}</h3>
                    <p>{m.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="nd-split-visual nd-sticky" data-rise>
            <figure className="nd-figure">
              <Elevator
                intensity={0.6}
                play={play}
                theme="dark"
                label="An elevator with four floors, one for each step"
                onRead={(t) => { if (t in FLOORS) setFloor(FLOORS[t]); }}
              />
              <figcaption>Step <span>0{floor + 1}</span> of 04</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="nd-section nd-niches" aria-labelledby="nd-niche-title">
        <div className="nd-wrap">
          <div className="nd-niche-head">
            <div>
              <h2 id="nd-niche-title" data-rise>More than one way to become a great VA</h2>
              <p className="nd-body" data-rise>Twelve services to start from, each with the tools clients expect.</p>
            </div>
            <figure className="nd-figure nd-figure-small" data-rise>
              <Settle intensity={0.6} play={play} theme="dark" label="Twelve tiles settling into one tree" onRead={setSettled} />
              <figcaption>{settled.startsWith("map") ? `${settled.replace("map ", "").split("·")[0]} of 12 in place` : "12 services"}</figcaption>
            </figure>
          </div>
          <ul className="nd-niche-list">
            {NICHES.map((n) => (
              <li key={n.title}>
                <h3>{n.title}</h3>
                <p>{n.sub}</p>
                <span>{n.tools}</span>
              </li>
            ))}
          </ul>
          <button className="nd-btn nd-btn-quiet nd-niche-cta" onClick={onAcademy}>Explore all {ACADEMY_COUNTS.paths} paths <Arrow /></button>
        </div>
      </section>

      <section className="nd-section nd-kit" aria-labelledby="nd-kit-title">
        <div className="nd-wrap">
          <h2 id="nd-kit-title" data-rise>Learn it, practise it, use it with real clients</h2>
          <ul className="nd-kit-list">
            <li data-rise>
              <span className="nd-kit-n">{ACADEMY_COUNTS.lessons}</span>
              <div><h3>Original lessons</h3><p>Organise files and shared folders. Write messages clients can act on. Lead a focused discovery conversation.</p></div>
              <button className="nd-link" onClick={onAcademy}>Open the Academy <Arrow /></button>
            </li>
            <li data-rise>
              <span className="nd-kit-n">{ACADEMY_COUNTS.templates}</span>
              <div><h3>Work templates</h3><p>Checklists, trackers and message drafts you can reuse in practice tasks and real work.</p></div>
              <button className="nd-link" onClick={onAcademy}>See templates <Arrow /></button>
            </li>
            <li data-rise>
              <span className="nd-kit-n"><Icon name="mic" size={22} /></span>
              <div><h3>Interview practice</h3><p>Rehearse with the demo interview, then test your microphone before a real call.</p></div>
              <span className="nd-kit-links">
                <button className="nd-link" onClick={onDemo}>Try the demo <Arrow /></button>
                <button className="nd-link" onClick={onMicTest}>Mic test <Arrow /></button>
              </span>
            </li>
          </ul>
        </div>
      </section>

      <section className="nd-final" aria-labelledby="nd-final-title">
        <div className="nd-wrap">
          <h2 id="nd-final-title" data-rise>You don't need to know everything. Just what to do next</h2>
          <div className="nd-actions" data-rise>
            <button className="nd-btn nd-btn-primary" onClick={onAcademy}>Enter the VA Academy <Arrow /></button>
            <button className="nd-btn nd-btn-quiet" onClick={onPlans}>See Pro membership</button>
          </div>
        </div>
      </section>

      <footer className="nd-foot">
        <div className="nd-wrap nd-foot-row">
          <span className="nd-foot-name">InterviewMate</span>
          <nav aria-label="Footer">
            <button onClick={onAcademy}>VA Academy</button>
            <button onClick={onDemo}>Interview demo</button>
            <button onClick={onMicTest}>Mic test</button>
            <button onClick={onPlans}>Membership</button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
