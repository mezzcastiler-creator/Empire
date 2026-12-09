import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { getStatus, PREVIEW } from "../lib/api";
import { getMotionPref, setMotionPref, useMotion, type MotionPref } from "../lib/motion";
import { ACADEMY_COUNTS } from "../academy/counts";
import { TOOL_CATALOG, type ToolId } from "../careers/catalog";
import { PLAN_CARDS, pesos } from "../lib/membership";
import { Icon } from "./ui";
import { Pearl } from "./landing/Pearl";
import { useLuxe } from "./landing/useLuxe";
import "./landing/landing.css";
import "./landing/landing-bright.css";

// Home page, "studio at night": a real-time iridescent pearl (the coach that listens), a phone that
// turns to face you as the copilot works, stacking roadmap cards and a closing portal of light.
// Copy stays honest: sample content is labelled fictional and no client results are claimed.

const pad = (n: number) => n.toString().padStart(2, "0");

const MILESTONES = [
  { n: "01", tag: "Discover", title: "Choose one service", text: "Find a VA niche that matches your interests, strengths and the work you are willing to practise." },
  { n: "02", tag: "Practise", title: "Learn the real workflow", text: "See which tools to open, what each one does, which buttons matter and how to check your own work." },
  { n: "03", tag: "Prove", title: "Create honest proof", text: "Finish guided practice tasks and turn the best outputs into a portfolio you can show with confidence." },
  { n: "04", tag: "Connect", title: "Approach clients", text: "Prepare your offer, applications, discovery-call answers, pricing questions and a follow-up routine." },
];

const NICHES = [
  { title: "Graphic Design VA", sub: "Social posts, flyers, brand kits", tools: "Canva · Adobe Express" },
  { title: "Social Media Manager", sub: "Calendars, publishing, reports", tools: "Meta Business Suite · Canva" },
  { title: "E-commerce VA", sub: "Listings, orders, inventory", tools: "Shopify · Google Sheets" },
  { title: "Video Editing VA", sub: "Reels, captions, short edits", tools: "CapCut · DaVinci Resolve" },
  { title: "Executive Assistant", sub: "Inbox, calendar, meetings", tools: "Google Workspace · Notion" },
  { title: "Lead Generation VA", sub: "Research, CRM, outreach", tools: "HubSpot · Sheets" },
  { title: "Customer Support VA", sub: "Tickets, replies, escalation", tools: "Gmail · Helpdesk" },
  { title: "Podcast & YouTube VA", sub: "Show notes, uploads, assets", tools: "Drive · Docs · Canva" },
  { title: "Recruitment VA", sub: "Applicants and scheduling", tools: "Sheets · Calendar" },
  { title: "Travel & Concierge VA", sub: "Itineraries and bookings", tools: "Calendar · Sheets" },
  { title: "Online Course VA", sub: "Lesson QA, learner support", tools: "Drive · LMS" },
  { title: "Project Coordination VA", sub: "Boards, SOPs, reporting", tools: "Trello · Sheets" },
];

const STATEMENT =
  "You don't need experience to start. You need one useful skill, honest proof that you can do it, and the words to explain it to your first client.";

const SHOW_STEPS = [
  { k: "Listen", title: "It hears the question.", text: "While the client talks, InterviewMate picks out the question, so you never have to type it mid-call." },
  { k: "Draft", title: "It answers from your proof.", text: "Suggestions are built only from your own background: your skills, practice projects and portfolio work." },
  { k: "Check", title: "It checks every claim.", text: "Each line is matched to a source in your profile. Anything it can't back up is flagged, not said." },
];

function Arrow() {
  return <span className="lx-arrow" aria-hidden="true"><Icon name="arrow" size={15} /></span>;
}

/** Splits a line into masked words that rise in sequence. */
function Rise({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i, all) => (
        <Fragment key={i}>
          <span className="lx-w"><span style={{ "--d": `${delay + i * 70}ms` } as CSSProperties}>{w}</span></span>
          {i < all.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

function Statement({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <p className="lx-statement-text" data-fill={words.length}>
      {words.map((w, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>
      ))}
    </p>
  );
}

/** The phone in the showcase: a fictional, clearly labelled copilot session. */
function PhoneMock() {
  return (
    <div className="lx-phone" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => <i key={i} className="lx-phone-edge" style={{ "--z": i } as CSSProperties} />)}
      <div className="lx-phone-body">
        <div className="lx-screen">
          <div className="lx-island" />
          <div className="lx-scr-top"><span>9:41</span><span className="lx-scr-sig"><b /><b /><b /></span></div>
          <div className="lx-scr-head">
            <span className="lx-live"><i /> Listening</span>
            <span className="lx-scr-tag">Fictional sample</span>
          </div>
          <div className="lx-wave">{Array.from({ length: 28 }, (_, i) => <b key={i} style={{ "--i": i } as CSSProperties} />)}</div>
          <div className="lx-bubble lx-s1">
            <small>Client asked</small>
            “Have you handled product listings before?”
          </div>
          <div className="lx-suggest lx-s2">
            <small><Icon name="spark" size={12} /> Suggested answer</small>
            <p>“I’m building this skill through a practice store project. I’ve organised product details, checked titles and variations, and flagged missing information instead of guessing.”</p>
          </div>
          <div className="lx-verify lx-s3">
            <span className="lx-strong"><Icon name="shield" size={12} /> Strong</span>
            <span>2 of 2 claims backed</span>
          </div>
          <div className="lx-src lx-s3"><b>S2</b> Practice store project · portfolio</div>
          <div className="lx-next lx-s3">
            <small>Likely follow-up</small>
            “How do you handle missing product details?”
          </div>
          <div className="lx-dock"><span><Icon name="mic" size={12} /> Listening</span><span><Icon name="copy" size={12} /> Copy</span></div>
        </div>
      </div>
    </div>
  );
}

const FEATURED_TOOLS: ToolId[] = ["niche", "planner", "mock", "safety", "tracker", "portfolio"];
const [FREE_PLAN, PRO_PLAN, ANNUAL_PLAN] = PLAN_CARDS;

export function Landing({ onDemo, onMicTest, onAcademy, onTools, onAccount, onPlans }: {
  onDemo: () => void;
  onMicTest: () => void;
  onAcademy: () => void;
  onTools: (tool?: ToolId) => void;
  onAccount: () => void;
  onPlans: () => void;
}) {
  const [ready, setReady] = useState<"checking" | "ai" | "local">("checking");
  const [pref, setPref] = useState<MotionPref>(getMotionPref());
  const motion = useMotion();
  const root = useRef<HTMLElement>(null);
  const heroScroll = useRef<((p: number) => void) | null>(null);
  useLuxe(root, motion, heroScroll);

  useEffect(() => {
    getStatus().then((status) => setReady(status?.aiConfigured && !PREVIEW && status.tier === "paid" ? "ai" : "local"));
  }, []);

  const stats = [
    { n: ACADEMY_COUNTS.paths, label: "Learning paths" },
    { n: ACADEMY_COUNTS.lessons, label: "Original lessons" },
    { n: ACADEMY_COUNTS.templates, label: "Work templates" },
  ];
  const rowA = NICHES.slice(0, 6).map((n) => n.title);
  const rowB = NICHES.slice(6).map((n) => n.title);

  return (
    <main className="lx" ref={root}>
      <div className="lx-grain" aria-hidden="true" />

      {/* ---------- Hero ---------- */}
      <section className="lx-hero" data-scene="hero" aria-labelledby="lx-title">
        <div className="lx-hero-glow" aria-hidden="true"><i /><i /><i /></div>
        <div className="lx-hero-stage">
          <Pearl scrollRef={heroScroll} />
          <div className="lx-chips" aria-hidden="true">
            <span className="lx-chip lx-chip-a"><b>01</b> Learn <small>one skill at a time</small></span>
            <span className="lx-chip lx-chip-b"><b>02</b> Build <small>proof clients can see</small></span>
            <span className="lx-chip lx-chip-c"><b>03</b> Pitch <small>answers you can back up</small></span>
          </div>
        </div>
        <div className="lx-hero-copy">
          <p className={`lx-status ${ready}`} role="status">
            <i aria-hidden="true" />
            {ready === "checking" ? "Preparing your studio" : ready === "ai" ? "Paid AI service connected" : "Free interview coach included"}
          </p>
          <h1 id="lx-title" className="lx-h1">
            <span className="lx-line"><Rise text="From beginner" delay={120} /></span>
            <span className="lx-line"><Rise text="to" delay={260} />{" "}<em><Rise text="client-ready." delay={330} /></em></span>
          </h1>
          <p className="lx-sub lx-in" style={{ "--d": "620ms" } as CSSProperties}>
            Learn one VA service step by step, build honest proof of your work, and walk into your first client call ready.
          </p>
          <div className="lx-actions lx-in" style={{ "--d": "760ms" } as CSSProperties}>
            <button className="lx-btn lx-btn-pearl" onClick={onAcademy} data-magnet>Start learning free <Arrow /></button>
            <button className="lx-btn lx-btn-glass" onClick={onDemo}><Icon name="play" size={15} /> Try the interview demo</button>
          </div>
        </div>
        <dl className="lx-stats lx-in" style={{ "--d": "900ms" } as CSSProperties}>
          {stats.map((s) => (
            <div key={s.label}><dt>{s.label}</dt><dd data-count={s.n} data-pad="2">{pad(s.n)}</dd></div>
          ))}
          <div><dt>To start learning</dt><dd>₱0</dd></div>
        </dl>
        <div className="lx-cue" aria-hidden="true"><span /></div>
      </section>

      {/* ---------- Niche marquee ---------- */}
      <section className="lx-marquee" data-scene="through" aria-label="VA specialisations you can learn">
        <div className="lx-mq-row lx-mq-a">
          <div className="lx-mq-track">
            {[...rowA, ...rowA].map((t, i) => <span key={i} aria-hidden={i >= rowA.length}>{t}<i aria-hidden="true">✦</i></span>)}
          </div>
        </div>
        <div className="lx-mq-row lx-mq-b" aria-hidden="true">
          <div className="lx-mq-track">
            {[...rowB, ...rowB].map((t, i) => <span key={i}>{t}<i>✦</i></span>)}
          </div>
        </div>
      </section>

      {/* ---------- Statement ---------- */}
      <section className="lx-statement" aria-label="Why InterviewMate">
        <Statement text={STATEMENT} />
        <p className="lx-statement-sub" data-rv>Original lessons, practice projects and interview prep, made for beginners. <span>No invented client history.</span></p>
      </section>

      {/* ---------- Showcase: the phone turns to face you ---------- */}
      <section className="lx-show" data-scene="pin" aria-labelledby="lx-show-title">
        <div className="lx-show-stage">
          <div className="lx-show-copy">
            <p className="lx-kicker">The live interview coach</p>
            <h2 id="lx-show-title">Your coach, <em>live</em> on the call.</h2>
            <ol className="lx-show-steps">
              {SHOW_STEPS.map((s, i) => (
                <li key={s.k} className={`lx-step-${i + 1}`}>
                  <span className="lx-step-k">{pad(i + 1)} · {s.k}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <button className="lx-link" onClick={onDemo}>See it work in the demo <Icon name="arrow" size={15} /></button>
          </div>
          <div className="lx-show-device">
            <div className="lx-device-glow" aria-hidden="true" />
            <div className="lx-device-rig">
              <PhoneMock />
              <span className="lx-call lx-call-1" aria-hidden="true"><Icon name="mic" size={14} /> Question detected</span>
              <span className="lx-call lx-call-2" aria-hidden="true"><Icon name="file" size={14} /> From your own proof</span>
              <span className="lx-call lx-call-3" aria-hidden="true"><Icon name="check" size={14} /> Every claim checked</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Roadmap: stacking cards ---------- */}
      <section className="lx-section lx-road" aria-labelledby="lx-road-title">
        <div className="lx-head" data-rv>
          <p className="lx-kicker">The path</p>
          <h2 id="lx-road-title">Four steps. <em>One direction.</em></h2>
          <p>No pile of a hundred tools. We teach the next useful action, explain why it matters, and let you practise before you move on.</p>
        </div>
        <ol className="lx-stack" data-stack>
          {MILESTONES.map((m, i) => (
            <li key={m.n} className={`lx-card lx-card-${i + 1}`} style={{ "--i": i } as CSSProperties}>
              <div className="lx-card-inner">
                <div className="lx-card-art" aria-hidden="true"><i /><b /></div>
                <span className="lx-card-n" aria-hidden="true">{m.n}</span>
                <div className="lx-card-copy">
                  <span className="lx-card-tag">{m.n} · {m.tag}</span>
                  <h3>{m.title}</h3>
                  <p>{m.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Specialisations: tilt cards ---------- */}
      <section className="lx-section lx-niches-sec" aria-labelledby="lx-niche-title">
        <div className="lx-head lx-head-row" data-rv>
          <div>
            <p className="lx-kicker">Specialisations</p>
            <h2 id="lx-niche-title">More than one way to become a <em>great VA.</em></h2>
          </div>
          <div>
            <p>Explore practical career paths, see the tools each niche uses, and know exactly what a beginner should learn and deliver first.</p>
            <button className="lx-btn lx-btn-pearl" onClick={onAcademy} data-magnet>Explore all {ACADEMY_COUNTS.paths} paths <Arrow /></button>
          </div>
        </div>
        <ul className="lx-niches">
          {NICHES.map((n, i) => (
            <li key={n.title} data-rv style={{ "--d": `${(i % 4) * 60}ms` } as CSSProperties}>
              <button className="lx-niche" onClick={onAcademy} data-tilt>
                <span className="lx-niche-i">{pad(i + 1)}</span>
                <b>{n.title}</b>
                <small>{n.sub}</small>
                <span className="lx-niche-tools">{n.tools}</span>
                <span className="lx-niche-go" aria-hidden="true"><Icon name="arrow" size={15} /></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- Career tools ---------- */}
      <section className="lx-section lx-tools-sec" aria-labelledby="lx-tools-title">
        <div className="lx-head lx-head-row" data-rv>
          <div>
            <p className="lx-kicker">Career tools</p>
            <h2 id="lx-tools-title">{TOOL_CATALOG.length} tools for the <em>work around the work.</em></h2>
          </div>
          <div>
            <p>Find your niche, plan your month, check a job post for scams and track every application. Free, and saved on your own device.</p>
            <button className="lx-btn lx-btn-pearl" onClick={() => onTools()} data-magnet>Open all {TOOL_CATALOG.length} tools <Arrow /></button>
          </div>
        </div>
        <ul className="lx-toolgrid">
          {FEATURED_TOOLS.map((id, i) => {
            const tool = TOOL_CATALOG.find((item) => item.id === id)!;
            return (
              <li key={id} data-rv style={{ "--d": `${(i % 3) * 70}ms` } as CSSProperties}>
                <button className="lx-tool" onClick={() => onTools(id)} data-tilt>
                  <span className="lx-tool-ic" aria-hidden="true"><Icon name={tool.icon} size={18} /></span>
                  <span className="lx-tool-group">{tool.group}</span>
                  <b>{tool.name}</b>
                  <small>{tool.line}</small>
                  <span className="lx-niche-go" aria-hidden="true"><Icon name="arrow" size={15} /></span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- Toolkit bento ---------- */}
      <section className="lx-section" aria-labelledby="lx-kit-title">
        <div className="lx-head" data-rv>
          <p className="lx-kicker">The toolkit</p>
          <h2 id="lx-kit-title">Learn it. Practise it. <em>Use it with real clients.</em></h2>
        </div>
        <div className="lx-bento">
          <article className="lx-tile lx-tile-feature" data-rv data-tilt>
            <div className="lx-tile-art" aria-hidden="true">
              <span><b>01</b> Organise files and shared folders</span>
              <span><b>02</b> Write messages clients can act on</span>
              <span><b>03</b> Lead a focused discovery conversation</span>
            </div>
            <span className="lx-tile-tag">Learn</span>
            <strong><span data-count={ACADEMY_COUNTS.lessons}>{ACADEMY_COUNTS.lessons}</span></strong>
            <h3>Lessons that start at zero</h3>
            <p>Plain-language steps, tool walkthroughs, guided exercises and knowledge checks. No assumed experience.</p>
          </article>
          <article className="lx-tile" data-rv data-tilt style={{ "--d": "80ms" } as CSSProperties}>
            <span className="lx-tile-tag">Build</span>
            <strong><span data-count={ACADEMY_COUNTS.templates}>{ACADEMY_COUNTS.templates}</span></strong>
            <h3>A portfolio with real proof</h3>
            <p>Labelled practice projects, checklists, reports and case studies that show what you can actually do.</p>
          </article>
          <article className="lx-tile" data-rv data-tilt style={{ "--d": "160ms" } as CSSProperties}>
            <span className="lx-tile-tag">Practise</span>
            <h3>Rehearse the first client call</h3>
            <p>Common client questions, discovery calls and scope talks, with honest answer guidance.</p>
            <button className="lx-link" onClick={onDemo}>Open the interview demo <Icon name="arrow" size={15} /></button>
          </article>
          <article className="lx-tile" data-rv data-tilt style={{ "--d": "240ms" } as CSSProperties}>
            <span className="lx-tile-tag">Grow</span>
            <h3>A system for finding clients</h3>
            <p>A focused offer, research on suitable openings, tailored applications and a follow-up routine.</p>
            <button className="lx-link" onClick={onMicTest}><Icon name="mic" size={15} /> Test your microphone</button>
          </article>
        </div>
      </section>

      {/* ---------- Free and Pro ---------- */}
      <section className="lx-section lx-plans-sec" aria-labelledby="lx-plans-title">
        <div className="lx-head" data-rv>
          <p className="lx-kicker">Membership</p>
          <h2 id="lx-plans-title">Start free. <em>Go Pro when you're ready.</em></h2>
          <p>Pro is prepaid for 30 or 365 days through PayMongo (QR Ph, GCash, Maya and more). Nothing renews automatically: when your days end you go back to Free, and you renew only if you want to.</p>
        </div>
        <div className="lx-plans">
          <article className="lx-plan" data-rv>
            <span className="lx-tile-tag">{FREE_PLAN.name}</span>
            <p className="lx-plan-price"><strong>{pesos(FREE_PLAN.defaultPhp)}</strong> <small>{FREE_PLAN.cadence}</small></p>
            <ul>{FREE_PLAN.features.map((f) => <li key={f}><Icon name="check" size={15} /> {f}</li>)}</ul>
            <button className="lx-btn lx-btn-glass" onClick={onAcademy}>Start learning free</button>
          </article>
          <article className="lx-plan lx-plan-pro" data-rv style={{ "--d": "90ms" } as CSSProperties}>
            <span className="lx-tile-tag">Pro membership</span>
            <p className="lx-plan-price"><strong>{pesos(PRO_PLAN.defaultPhp)}</strong> <small>{PRO_PLAN.cadence}</small></p>
            <p className="lx-plan-alt">or {pesos(ANNUAL_PLAN.defaultPhp)} {ANNUAL_PLAN.cadence}, paid once</p>
            <ul>{PRO_PLAN.features.map((f) => <li key={f}><Icon name="check" size={15} /> {f}</li>)}</ul>
            <button className="lx-btn lx-btn-pearl" onClick={onPlans} data-magnet>Compare plans <Arrow /></button>
          </article>
        </div>
      </section>

      {/* ---------- Final call: portal of light ---------- */}
      <section className="lx-final" data-scene="through" aria-labelledby="lx-final-title">
        <div className="lx-portal" aria-hidden="true"><i /><b /><span /></div>
        <div className="lx-final-copy" data-rv>
          <p className="lx-kicker">Your next step</p>
          <h2 id="lx-final-title">You don't need to know everything. <em>Just what to do next.</em></h2>
          <p>Start with the free lessons. Build one strong sample. Practise one client conversation.</p>
          <div className="lx-actions lx-actions-center">
            <button className="lx-btn lx-btn-pearl" onClick={onAcademy} data-magnet>Enter the VA Academy <Arrow /></button>
            <button className="lx-btn lx-btn-glass" onClick={onPlans}>See Pro membership</button>
          </div>
        </div>
      </section>

      <footer className="lx-footer">
        <div className="lx-footer-top">
          <nav className="lx-footer-links" aria-label="Footer">
            <button onClick={onAcademy}>VA Academy</button>
            <button onClick={() => onTools()}>Career tools</button>
            <button onClick={onPlans}>Membership</button>
            <button onClick={onAccount}>Sign in / Register</button>
            <button onClick={onMicTest}>Microphone test</button>
          </nav>
          <div className="lx-motion" role="group" aria-label="Animation preference">
            <span>Motion</span>
            {(["auto", "full", "reduced"] as MotionPref[]).map((mode) => (
              <button key={mode} aria-pressed={pref === mode} onClick={() => { setMotionPref(mode); setPref(mode); }}>
                {mode === "auto" ? "Auto" : mode === "full" ? "Full" : "Reduced"}
              </button>
            ))}
          </div>
        </div>
        <p className="lx-wordmark" aria-hidden="true">InterviewMate</p>
        <p className="lx-footer-note">InterviewMate AI · A practical learning and interview studio. Learn · Build · Get hired.</p>
      </footer>
    </main>
  );
}
