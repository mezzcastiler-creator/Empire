import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { getStatus, PREVIEW } from "../lib/api";
import { getMotionPref, setMotionPref, useMotion, type MotionPref } from "../lib/motion";
import { ACADEMY_COUNTS } from "../academy/counts";
import { Icon } from "./ui";

/** Public media folder, resolved against the build base so the page works under any path. */
const MEDIA = `${import.meta.env.BASE_URL}media/`;

// Home page. Structure follows an editorial monochrome layout: an inset hero with real footage,
// a black statement band whose words fill in as you scroll, then calm paper sections.
// Everything decorative is CSS; the only media is one self-hosted, muted, looping video.

const pad = (n: number) => n.toString().padStart(2, "0");

const MILESTONES = [
  { n: "01", tag: "Discover", title: "Choose one service", text: "Find a VA niche that matches your interests, strengths, and the work you are willing to practise." },
  { n: "02", tag: "Practise", title: "Learn the actual workflow", text: "See which tools to open, what each one does, which buttons matter, and how to check your work." },
  { n: "03", tag: "Prove", title: "Create proof", text: "Finish guided practice tasks and turn the best outputs into an honest, presentable portfolio." },
  { n: "04", tag: "Connect", title: "Approach clients", text: "Prepare your offer, applications, discovery-call answers, pricing questions, and follow-up routine." },
];

const NICHES = [
  { title: "Graphic Design VA", sub: "Social posts, flyers, brand kits", tools: "Canva · Adobe Express" },
  { title: "Social Media Manager", sub: "Content calendars, publishing, reports", tools: "Meta Business Suite · Canva" },
  { title: "E-commerce VA", sub: "Product listings, orders, inventory", tools: "Shopify · Google Sheets" },
  { title: "Video Editing VA", sub: "Reels, captions, short-form edits", tools: "CapCut · DaVinci Resolve" },
  { title: "Executive Assistant", sub: "Inbox, calendar, meeting support", tools: "Google Workspace · Notion" },
  { title: "Lead Generation VA", sub: "Prospect research, CRM, outreach", tools: "HubSpot · Sheets" },
  { title: "Customer Support VA", sub: "Tickets, replies, escalation", tools: "Gmail · Helpdesk workflows" },
  { title: "Podcast & YouTube VA", sub: "Show notes, uploads, episode assets", tools: "Drive · Docs · Canva" },
  { title: "Recruitment VA", sub: "Applicant tracking and scheduling", tools: "Sheets · Calendar" },
  { title: "Travel & Concierge VA", sub: "Itineraries and travel coordination", tools: "Calendar · Sheets" },
  { title: "Online Course VA", sub: "Lesson QA and learner support", tools: "Drive · LMS workflows" },
  { title: "Project Coordination VA", sub: "Task boards, SOPs, reporting", tools: "Trello · Sheets" },
];

const STATEMENT =
  "You don't need experience to start. You need one useful skill, honest proof that you can do it, and the words to explain it to your first client.";

/** Adds .is-in to every [data-rv] element once it scrolls into view. */
function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>("[data-rv]"));
    if (typeof IntersectionObserver === "undefined") {
      items.forEach((i) => i.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}

/** Muted looping footage. Paused when off screen, skipped for reduced motion, low-power devices and Data Saver. */
function Footage({ className, eager = false }: { className?: string; eager?: boolean }) {
  const motion = useMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [small] = useState(() => typeof matchMedia === "function" && matchMedia("(max-width: 760px)").matches);
  const saveData = typeof navigator !== "undefined" && (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const play = motion === "full" && !saveData;

  useEffect(() => {
    const v = video.current;
    const w = wrap.current;
    if (!v || !w || !play) return;
    if (typeof IntersectionObserver === "undefined") {
      v.play().catch(() => undefined);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) v.play().catch(() => undefined);
      else v.pause();
    }, { threshold: 0.05 });
    io.observe(w);
    return () => io.disconnect();
  }, [play]);

  const poster = small ? `${MEDIA}hero-poster-960.jpg` : `${MEDIA}hero-poster.jpg`;
  return (
    <div ref={wrap} className={`lp-footage${ready ? " is-ready" : ""}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <img src={poster} alt="" width={small ? 960 : 1600} height={small ? 640 : 1066} decoding="async" fetchPriority={eager ? "high" : "auto"} loading={eager ? "eager" : "lazy"} />
      {play && (
        <video
          ref={video}
          src={small ? `${MEDIA}hero-960.mp4` : `${MEDIA}hero-1600.mp4`}
          muted
          loop
          playsInline
          preload={eager ? "auto" : "none"}
          poster={poster}
          onLoadedData={() => setReady(true)}
        />
      )}
    </div>
  );
}

/** The statement's words fill from grey to white in reading order as the band scrolls through the screen. */
function FillStatement({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const motion = useMotion();
  const words = text.split(" ");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (motion === "reduced") {
      el.style.setProperty("--fill", String(words.length + 3));
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the paragraph's top reaches 85% of the screen, 1 when its bottom reaches 45%.
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
      el.style.setProperty("--fill", (p * (words.length + 3)).toFixed(2));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [motion, words.length]);
  return (
    <p ref={ref} className="lp-statement-text">
      {words.map((w, i) => (
        <span key={i} style={{ "--i": i } as CSSProperties}>{w} </span>
      ))}
    </p>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="lp-label"><span aria-hidden="true">(</span>{children}<span aria-hidden="true">)</span></p>;
}

function Arrow() {
  return <span className="lp-arrow" aria-hidden="true"><Icon name="arrow" size={15} /></span>;
}

export function Landing({ onDemo, onMicTest, onAcademy, onAccount, onPlans }: {
  onDemo: () => void;
  onMicTest: () => void;
  onAcademy: () => void;
  onAccount: () => void;
  onPlans: () => void;
}) {
  const [ready, setReady] = useState<"checking" | "ai" | "local">("checking");
  const [pref, setPref] = useState<MotionPref>(getMotionPref());
  const root = useRef<HTMLElement>(null);
  useReveal(root);

  useEffect(() => {
    getStatus().then((status) => setReady(status?.aiConfigured && !PREVIEW && status.tier === "paid" ? "ai" : "local"));
  }, []);

  const stats = [
    { n: pad(ACADEMY_COUNTS.paths), label: "Learning paths" },
    { n: pad(ACADEMY_COUNTS.lessons), label: "Original lessons" },
    { n: pad(ACADEMY_COUNTS.templates), label: "Work templates" },
    { n: "₱0", label: "To start learning" },
  ];

  return (
    <main className="lp" ref={root}>
      {/* ---------- Hero ---------- */}
      <section className="lp-hero" aria-labelledby="lp-title">
        <Footage className="lp-hero-media" eager />
        <div className="lp-hero-copy">
          <p className={`lp-status lp-in ${ready}`} role="status">
            <i aria-hidden="true" />
            {ready === "checking" ? "Preparing your studio" : ready === "ai" ? "Paid AI service connected" : "Free local interview coach included"}
          </p>
          <h1 id="lp-title" className="lp-h1">
            <span className="lp-line"><span>From beginner</span></span>
            <span className="lp-line"><span>to <em>client-ready.</em></span></span>
          </h1>
          <p className="lp-sub lp-in">
            No experience needed. Learn one VA service step by step, build honest practice proof, and rehearse your first client call.
          </p>
          <div className="lp-actions lp-in">
            <button className="lp-btn lp-btn-ink" onClick={onAcademy}>Start learning free <Arrow /></button>
            <button className="lp-btn lp-btn-glass" onClick={onDemo}><Icon name="play" size={15} /> Try the interview demo</button>
          </div>
        </div>
        <dl className="lp-hero-stats lp-in">
          {stats.map((s) => (
            <div key={s.label}><dt>{s.label}</dt><dd>{s.n}</dd></div>
          ))}
        </dl>
      </section>

      {/* ---------- Bar + statement ---------- */}
      <section className="lp-dark" aria-label="Why InterviewMate">
        <div className="lp-bar">
          <span>Learn <b>·</b> Build <b>·</b> Get hired</span>
          <span className="lp-bar-mid"><i aria-hidden="true"><Icon name="arrow" size={13} /></i> Scroll</span>
          <span>Free to <b>start</b></span>
        </div>
        <div className="lp-statement">
          <FillStatement text={STATEMENT} />
          <p className="lp-statement-sub" data-rv>
            Original lessons, practice projects and interview prep, made for beginners. <span>No invented client history.</span>
          </p>
        </div>
      </section>

      {/* ---------- Roadmap ---------- */}
      <section className="lp-section lp-roadmap" aria-labelledby="lp-roadmap-title">
        <div className="lp-head" data-rv>
          <Label>The path</Label>
          <h2 id="lp-roadmap-title">Four steps.<br /><em>One direction.</em></h2>
          <p>We don't throw a hundred tools at a beginner. We teach the next useful action, explain why it matters, and let you practise before moving on.</p>
        </div>
        <ol className="lp-steps">
          {MILESTONES.map((m) => (
            <li key={m.n} data-rv>
              <span className="lp-step-n">{m.n}</span>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
              <span className="lp-step-tag">{m.tag}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ---------- Specialisations ---------- */}
      <section className="lp-section" aria-labelledby="lp-niche-title">
        <div className="lp-panel">
          <div className="lp-panel-head" data-rv>
            <Label>Specialisations</Label>
            <h2 id="lp-niche-title">More than one way to become a <em>great VA.</em></h2>
            <p>Explore practical career paths, see the tools each niche uses, and know exactly what a beginner should learn and deliver first.</p>
            <button className="lp-btn lp-btn-ink" onClick={onAcademy}>Explore all {ACADEMY_COUNTS.paths} paths <Arrow /></button>
          </div>
          <ul className="lp-niches">
            {NICHES.map((n, i) => (
              <li key={n.title} data-rv style={{ "--d": `${(i % 6) * 40}ms` } as CSSProperties}>
                <button onClick={onAcademy}>
                  <span className="lp-niche-i">{pad(i + 1)}</span>
                  <span className="lp-niche-t"><b>{n.title}</b><small>{n.sub}</small></span>
                  <span className="lp-niche-tools">{n.tools}</span>
                  <Icon name="arrow" size={16} className="lp-niche-go" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Interview practice ---------- */}
      <section className="lp-section lp-practice" aria-labelledby="lp-practice-title">
        <div className="lp-head" data-rv>
          <Label>Interview practice</Label>
          <h2 id="lp-practice-title">Know what to say.<br /><em>Know what you can prove.</em></h2>
          <p>Practise answers that are clear, specific and honest. The sample is a fictional beginner scenario, not a real client's testimonial or a claim about your experience.</p>
          <button className="lp-link" onClick={onDemo}>See how interview practice works <Icon name="arrow" size={15} /></button>
        </div>
        <article className="lp-answer" data-rv>
          <div className="lp-answer-top"><span><i aria-hidden="true" /> First client interview</span><span>Fictional practice</span></div>
          <p className="lp-answer-q">“Have you handled product listings before?”</p>
          <p className="lp-answer-label">An honest beginner answer</p>
          <p className="lp-answer-a">“I’m building this skill through a practice store project. I’ve learned how to organise product details, check titles and variations, and flag missing information instead of guessing. I can show you the sample workflow I created.”</p>
          <div className="lp-answer-foot"><span><Icon name="shield" size={15} /> No invented client history</span><span>45–60 sec answer</span></div>
        </article>
      </section>

      {/* ---------- Toolkit ---------- */}
      <section className="lp-section" aria-labelledby="lp-kit-title">
        <div className="lp-head lp-head-row" data-rv>
          <div>
            <Label>The toolkit</Label>
            <h2 id="lp-kit-title">Learn it. Practise it.<br /><em>Use it with real clients.</em></h2>
          </div>
          <p>Every feature has one job: help you gain a skill, prove it, explain it, or turn it into a client opportunity.</p>
        </div>
        <div className="lp-cards">
          <article className="lp-card lp-card-stone" data-rv>
            <span className="lp-card-tag">Learn</span>
            <strong>{ACADEMY_COUNTS.lessons}</strong>
            <h3>Lessons that start at zero</h3>
            <p>Plain-language steps, tool walkthroughs, guided exercises and knowledge checks. No assumed experience.</p>
          </article>
          <article className="lp-card lp-card-ink" data-rv>
            <span className="lp-card-tag">Build</span>
            <strong>{ACADEMY_COUNTS.templates}</strong>
            <h3>A portfolio with real proof</h3>
            <p>Labelled practice projects, checklists, reports and case studies that show what you can actually do.</p>
          </article>
          <article className="lp-card lp-card-photo" data-rv>
            <img src={`${MEDIA}path-detail.jpg`} alt="" width={900} height={882} loading="lazy" decoding="async" />
            <span className="lp-card-tag">Practise</span>
            <h3>Prepare for the first client call</h3>
            <p>Common client questions, discovery calls, scope talks and live interview listening, with honest answer guidance.</p>
          </article>
          <article className="lp-card lp-card-line" data-rv>
            <span className="lp-card-tag">Grow</span>
            <h3>A system for finding clients</h3>
            <p>A focused service offer, research on suitable openings, tailored applications and a follow-up routine.</p>
            <button className="lp-link" onClick={onMicTest}><Icon name="mic" size={15} /> Test your microphone</button>
          </article>
        </div>
      </section>

      {/* ---------- Final call ---------- */}
      <section className="lp-final" aria-labelledby="lp-final-title">
        <Footage className="lp-final-media" />
        <div className="lp-final-copy" data-rv>
          <Label>Your next step</Label>
          <h2 id="lp-final-title">You don't need to know everything.<br /><em>Just what to do next.</em></h2>
          <p>Start with the free lessons. Build one strong sample. Practise one client conversation.</p>
          <div className="lp-actions">
            <button className="lp-btn lp-btn-ink" onClick={onAcademy}>Enter the VA Academy <Arrow /></button>
            <button className="lp-btn lp-btn-glass" onClick={onPlans}>See Pro membership</button>
          </div>
        </div>
      </section>

      <footer className="lp-footer">
        <div className="lp-footer-brand">
          <span className="lp-wordmark">InterviewMate<sup>AI</sup></span>
          <small>Learn · Build · Get hired</small>
        </div>
        <nav className="lp-footer-links" aria-label="Footer">
          <button onClick={onAcademy}>VA Academy</button>
          <button onClick={onPlans}>Membership</button>
          <button onClick={onAccount}>Sign in / Register</button>
          <button onClick={onMicTest}>Microphone test</button>
        </nav>
        <div className="lp-footer-bottom">
          <p>InterviewMate AI · A practical learning and interview studio.</p>
          <div className="lp-motion" role="group" aria-label="Animation preference">
            <span>Motion</span>
            {(["auto", "full", "reduced"] as MotionPref[]).map((mode) => (
              <button key={mode} aria-pressed={pref === mode} onClick={() => { setMotionPref(mode); setPref(mode); }}>
                {mode === "auto" ? "Auto" : mode === "full" ? "Full" : "Reduced"}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </main>
  );
}
