import { Fragment, useRef, useState, type CSSProperties } from "react";
import { getMotionPref, setMotionPref, useMotion, type MotionPref } from "../lib/motion";
import { ACADEMY_COUNTS } from "../academy/counts";
import { TOOL_CATALOG, type ToolId } from "../careers/catalog";
import { PLAN_CARDS, pesos } from "../lib/membership";
import { Icon } from "./ui";
import { Pearl } from "./landing/Pearl";
import { useLuxe } from "./landing/useLuxe";
import { LiveCallShowcase } from "./landing/LiveCallShowcase";
import { VaExplainer } from "./landing/VaExplainer";
import { StartHere } from "./landing/StartHere";
import { CoachTeaser } from "./landing/CoachTeaser";
import { useTaglish } from "../lib/lang";
import type { LegalDoc } from "../lib/routes";
import { faqFor } from "./landing/faq";
import { useSiteInfo } from "../lib/siteInfo";
import "./landing/landing.css";
import "./landing/landing-bright.css";
import "./landing/landing-v39.css";
import "./landing/landing-daylight.css";
import "./landing/landing-phone.css";

// Home page: a hero with the listening pearl, the product shown first as a split-screen sample
// ("How it works"), a seven-step start path, a plain-language "What is a VA?" section for total
// beginners, the interview coach, niches, the four stages of the VA career journey, tools, plans,
// honest answers to common questions and a closing portal of light.
// Taglish help lines can be switched on or off.
// Copy stays honest: sample content is labelled fictional and no client results are claimed.

const pad = (n: number) => n.toString().padStart(2, "0");

const NICHES = [
  { title: "Graphic Design VA", sub: "Social posts, flyers, brand kits", tools: "Canva, Adobe Express" },
  { title: "Social Media Manager", sub: "Calendars, publishing, reports", tools: "Meta Business Suite, Canva" },
  { title: "E-commerce VA", sub: "Listings, orders, inventory", tools: "Shopify, Google Sheets" },
  { title: "Video Editing VA", sub: "Reels, captions, short edits", tools: "CapCut, DaVinci Resolve" },
  { title: "Executive Assistant", sub: "Inbox, calendar, meetings", tools: "Google Workspace, Notion" },
  { title: "Lead Generation VA", sub: "Research, CRM, outreach", tools: "HubSpot, Sheets" },
  { title: "Customer Support VA", sub: "Tickets, replies, escalation", tools: "Gmail, Helpdesk" },
  { title: "Podcast & YouTube VA", sub: "Show notes, uploads, assets", tools: "Drive, Docs, Canva" },
  { title: "Recruitment VA", sub: "Applicants and scheduling", tools: "Sheets, Calendar" },
  { title: "Travel & Concierge VA", sub: "Itineraries and bookings", tools: "Calendar, Sheets" },
  { title: "Online Course VA", sub: "Lesson QA, learner support", tools: "Drive, LMS" },
  { title: "Project Coordination VA", sub: "Boards, SOPs, reporting", tools: "Trello, Sheets" },
];

const STATEMENT =
  "You don't need experience to start. You need one useful skill, honest proof that you can do it, and the words to explain it to your first client.";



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

const FEATURED_TOOLS: ToolId[] = ["niche", "planner", "mock", "safety", "tracker", "portfolio"];
const [FREE_PLAN, PRO_PLAN, ANNUAL_PLAN] = PLAN_CARDS;

export function Landing({ onDemo, onMicTest, onAcademy, onTools, onAccount, onPlans, onCoach, onLegal, onGoals }: {
  onDemo: () => void;
  onGoals: () => void;
  onCoach: (tab?: "practice" | "learn" | "progress") => void;
  onMicTest: () => void;
  onAcademy: () => void;
  onTools: (tool?: ToolId) => void;
  onAccount: () => void;
  onPlans: () => void;
  onLegal: (doc: LegalDoc) => void;
}) {
  const [playSignal, setPlaySignal] = useState(0);
  const [pref, setPref] = useState<MotionPref>(getMotionPref());
  const motion = useMotion();
  const [taglish] = useTaglish();
  const site = useSiteInfo();
  const faq = faqFor(site.prices);
  const root = useRef<HTMLElement>(null);
  const heroScroll = useRef<((p: number) => void) | null>(null);
  useLuxe(root, motion, heroScroll);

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
            <span className="lx-chip lx-chip-d"><b>02</b> Build <small>proof clients can see</small></span>
            <span className="lx-chip lx-chip-b"><b>03</b> Practise <small>real client interviews</small></span>
            <span className="lx-chip lx-chip-c"><b>04</b> Apply <small>with answers you can back up</small></span>
          </div>
        </div>
        <div className="lx-hero-copy">
          <p className="lx-status local">
            <i aria-hidden="true" />
            Your complete VA career journey · Learn. Build. Practise. Apply.
          </p>
          <h1 id="lx-title" className="lx-h1">
            <span className="lx-line"><Rise text="From zero VA" delay={120} /></span>{" "}
            <span className="lx-line"><Rise text="experience to" delay={300} /></span>{" "}
            <span className="lx-line"><em><Rise text="client-ready." delay={440} /></em></span>
          </h1>
          <p className="lx-sub lx-in" style={{ "--d": "620ms" } as CSSProperties}>
            Learn practical <b>virtual assistant (VA)</b> skills, build your portfolio, practise real client interviews and prepare for your first client, all in one place.
            {taglish && <span className="lx-sub-tl" lang="tl">Walang experience? Okay lang. Sundan mo lang ang mga hakbang.</span>}
          </p>
          <div className="lx-actions lx-in" style={{ "--d": "760ms" } as CSSProperties}>
            <button className="lx-btn lx-btn-pearl" onClick={onAcademy} data-magnet>Start learning free <Arrow /></button>
            <button className="lx-btn lx-btn-glass" onClick={() => setPlaySignal((n) => n + 1)} aria-controls="how-it-works"><Icon name="play" size={15} /> Watch how it works</button>
          </div>
          <a className="lx-start-link lx-in" style={{ "--d": "840ms" } as CSSProperties} href="#start">New to all this? Follow the 7 steps <span aria-hidden="true">↓</span></a>
        </div>
        <dl className="lx-stats lx-in" style={{ "--d": "900ms" } as CSSProperties}>
          {stats.map((s) => (
            <div key={s.label}><dt>{s.label}</dt><dd data-count={s.n} data-pad="2">{pad(s.n)}</dd></div>
          ))}
          <div><dt>To start learning</dt><dd>₱0</dd></div>
        </dl>
        <div className="lx-cue" aria-hidden="true"><span className="lx-cue-line"><span /></span><small>Scroll</small></div>
      </section>

      {/* ---------- How it works: the product, shown before anything is asked of the visitor ---------- */}
      <LiveCallShowcase onDemo={onDemo} onPractise={() => onCoach("practice")} onMicTest={onMicTest} playSignal={playSignal} />

      <StartHere onAcademy={onAcademy} onMicTest={onMicTest} onDemo={onDemo} onNiche={() => onTools("niche")} onToolsDirectory={() => onTools("directory")} onPracticeTask={() => onTools("simulator")} onPortfolio={() => onTools("portfolio")} onApply={() => onTools("sprint")} />

      {/* ---------- Niche marquee ---------- */}
      <section className="lx-marquee" data-scene="through" aria-label="VA specialisations you can learn" data-section>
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

      {/* ---------- New here: what a VA is, in plain words ---------- */}
      <VaExplainer onRoadmap={() => onTools("roadmap")} onAcademy={onAcademy} />

      {/* ---------- Statement ---------- */}
      <section className="lx-statement" aria-label="Why InterviewMate" data-section>
        <Statement text={STATEMENT} />
        <p className="lx-statement-sub" data-rv>Original lessons, practice projects and interview prep, made for beginners. <span>No invented client history.</span></p>
      </section>

      {/* ---------- Interview coach: practise, get feedback, learn ---------- */}
      <CoachTeaser onCoach={onCoach} />

      {/* ---------- Specialisations: tilt cards ---------- */}
      <section className="lx-section lx-niches-sec" aria-labelledby="lx-niche-title" data-section>
        <div className="lx-head lx-head-row" data-rv>
          <div>
            <h2 id="lx-niche-title">More than one way to become a <span className="hl">great VA.</span></h2>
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
      <section className="lx-section lx-tools-sec" aria-labelledby="lx-tools-title" data-section>
        <div className="lx-head lx-head-row" data-rv>
          <div>
            <h2 id="lx-tools-title">{TOOL_CATALOG.length} tools for the <span className="hl">work around the work.</span></h2>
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

      {/* ---------- The VA career journey: four stages, each opening the part of the app that does it ---------- */}
      <section className="lx-section lx-journey-sec" aria-labelledby="lx-kit-title" data-section>
        <div className="lx-head" data-rv>
          <h2 id="lx-kit-title">Your complete VA career journey. <span className="hl">Learn. Build. Practise. Apply.</span></h2>
          <p>Each stage opens a part of InterviewMate you can use today. Everything you make is saved so you can pick up where you stopped.</p>
        </div>
        <div className="lx-bento">
          <article className="lx-tile lx-tile-feature" data-rv data-tilt>
            <div className="lx-tile-art" aria-hidden="true">
              <span><b>01</b> Organise files and shared folders</span>
              <span><b>02</b> Write messages clients can act on</span>
              <span><b>03</b> Lead a focused discovery conversation</span>
            </div>
            <span className="lx-tile-tag">01 · Learn</span>
            <strong><span data-count={ACADEMY_COUNTS.lessons}>{ACADEMY_COUNTS.lessons}</span></strong>
            <h3>Lessons that start at zero</h3>
            <p>{ACADEMY_COUNTS.paths} learning paths with plain-language steps, tool walkthroughs, guided exercises and knowledge checks. No assumed experience.</p>
            <button className="lx-link" onClick={onAcademy}>Open the VA Academy <Icon name="arrow" size={15} /></button>
          </article>
          <article className="lx-tile" data-rv data-tilt style={{ "--d": "80ms" } as CSSProperties}>
            <span className="lx-tile-tag">02 · Build</span>
            <h3>Proof a client can see</h3>
            <p>Practice client tasks with a brief, a rubric and a sample answer, mock client projects, and {ACADEMY_COUNTS.templates} work templates for your portfolio.</p>
            <button className="lx-link" onClick={() => onTools("simulator")}>Try a practice client task <Icon name="arrow" size={15} /></button>
          </article>
          <article className="lx-tile" data-rv data-tilt style={{ "--d": "160ms" } as CSSProperties}>
            <span className="lx-tile-tag">03 · Practise</span>
            <h3>Mock interviews with a debrief</h3>
            <p>Pick your VA role and the kind of interview. Answer one question at a time, then get a report on what to keep and what to fix.</p>
            <button className="lx-link" onClick={() => onCoach("practice")}>Start a mock interview <Icon name="arrow" size={15} /></button>
          </article>
          <article className="lx-tile" data-rv data-tilt style={{ "--d": "240ms" } as CSSProperties}>
            <span className="lx-tile-tag">04 · Apply</span>
            <h3>One workspace per job</h3>
            <p>Save each job you want with its own description and resume, practise the questions it is likely to ask, and track your applications.</p>
            <button className="lx-link" onClick={onGoals}>Set up a job goal <Icon name="arrow" size={15} /></button>
          </article>
        </div>
      </section>

      {/* ---------- Free and Pro ---------- */}
      <section className="lx-section lx-plans-sec" aria-labelledby="lx-plans-title" data-section>
        <div className="lx-head" data-rv>
          <h2 id="lx-plans-title">Start free. <span className="hl">Go Pro when you're ready.</span></h2>
          <p>Pro is prepaid for 30 or 365 days and paid with our GCash QR. We check each payment by hand before Pro switches on. Nothing renews automatically: when your days end you go back to Free, and you renew only if you want to.</p>
        </div>
        <div className="lx-plans">
          <article className="lx-plan" data-rv>
            <h3 className="lx-plan-name">{FREE_PLAN.name}</h3>
            <p className="lx-plan-price"><strong>{pesos(FREE_PLAN.defaultPhp)}</strong> <small>{FREE_PLAN.cadence}</small></p>
            <ul>{FREE_PLAN.features.map((f) => <li key={f}><Icon name="check" size={15} /> {f}</li>)}</ul>
            <button className="lx-btn lx-btn-glass" onClick={onAcademy}>Start learning free</button>
          </article>
          <article className="lx-plan lx-plan-pro" data-rv style={{ "--d": "90ms" } as CSSProperties}>
            <h3 className="lx-plan-name">Pro membership</h3>
            <p className="lx-plan-price"><strong>{pesos(site.prices.monthly)}</strong> <small>{PRO_PLAN.cadence}</small></p>
            <p className="lx-plan-alt">or {pesos(site.prices.annual)} {ANNUAL_PLAN.cadence}, paid once</p>
            <ul>{PRO_PLAN.features.map((f) => <li key={f}><Icon name="check" size={15} /> {f}</li>)}</ul>
            <button className="lx-btn lx-btn-pearl" onClick={onPlans} data-magnet>Compare plans <Arrow /></button>
          </article>
        </div>
      </section>

      {/* ---------- Honest answers to common questions ---------- */}
      <section className="lx-section lx-faq-sec" aria-labelledby="lx-faq-title" data-section>
        <div className="lx-head" data-rv>
          <h2 id="lx-faq-title">Questions beginners <span className="hl">ask first.</span></h2>
        </div>
        <div className="lx-faq">
          {faq.map((item) => (
            <details key={item.q} className="lx-faq-item">
              <summary>{item.q}<span className="lx-faq-icon" aria-hidden="true" /></summary>
              <p>{item.a}</p>
              {taglish && item.tl && <p className="lx-faq-tl" lang="tl">{item.tl}</p>}
            </details>
          ))}
        </div>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
        })}</script>
      </section>

      {/* ---------- Final call: portal of light ---------- */}
      <section className="lx-final" data-scene="through" aria-labelledby="lx-final-title" data-section>
        <div className="lx-portal" aria-hidden="true"><i /><b /><span /></div>
        <div className="lx-final-copy" data-rv>
          <h2 id="lx-final-title">You don't need to know everything. <span className="hl">Just what to do next.</span></h2>
          <p>Start with the free lessons. Build one strong sample. Practise one client conversation.</p>
          <div className="lx-actions lx-actions-center">
            <button className="lx-btn lx-btn-pearl" onClick={onAcademy} data-magnet>Enter the VA Academy <Arrow /></button>
            <button className="lx-btn lx-btn-glass" onClick={onPlans}>See Pro membership</button>
          </div>
        </div>
      </section>

      <footer className="lx-footer" data-section>
        <div className="lx-footer-top">
          <nav className="lx-footer-links" aria-label="Footer">
            <button onClick={() => onCoach("practice")}>Interview coach</button>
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
        <p className="lx-footer-note">InterviewMate AI is a practical learning and interview studio for new virtual assistants.</p>
        <nav className="lx-legal" aria-label="Policies">
          {(["privacy", "terms", "refunds"] as LegalDoc[]).map((doc) => (
            <a key={doc} href={`/${doc}`} onClick={(event) => { event.preventDefault(); onLegal(doc); }}>
              {doc === "privacy" ? "Privacy" : doc === "terms" ? "Terms" : "Refunds"}
            </a>
          ))}
          <span>© {new Date().getFullYear()} InterviewMate AI</span>
        </nav>
        <p className="lx-footer-note lx-version">Version {import.meta.env.VITE_APP_VERSION}</p>
      </footer>
    </main>
  );
}
