import { useEffect, useRef, useState, type ReactNode } from "react";
import { getStatus, PREVIEW } from "../lib/api";
import { getMotionPref, setMotionPref, type MotionPref } from "../lib/motion";
import { Orb } from "./Orb";
import { Icon } from "./ui";
import { TRACKS, TOOLKIT_OUTLINE } from "../academy/catalog";

function Reveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let observer: IntersectionObserver | null = null;
    let raf = 0;
    const show = () => {
      setInView(true);
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (el.getBoundingClientRect().top < window.innerHeight - 20) show();
      });
    };
    observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) show();
    }, { rootMargin: "0px 0px -35px 0px" });
    if (!observer) {
      setInView(true);
      return;
    }
    observer.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return <div ref={ref} className={`reveal ${inView ? "in" : ""}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

const FEATURES = [
  { icon: "book" as const, tag: "LEARN", title: "Lessons that start at zero", text: "Try the first beginner lessons and one sample in every niche for free. Pro unlocks the complete tool-by-tool workflows, exercises, and assessments." },
  { icon: "file" as const, tag: "BUILD", title: "A portfolio with real proof", text: "Preview honest practice samples for free. Pro unlocks the full template vault, guided portfolio projects, and case-study builders." },
  { icon: "mic" as const, tag: "PRACTISE", title: "Prepare for the first client call", text: "Try sample interview questions for free. Pro unlocks the full Interview Gym, client-call practice, and private-profile live interview copilot." },
  { icon: "spark" as const, tag: "GROW", title: "A system for finding clients", text: "See how a client-ready plan works. Pro unlocks the service-offer builder, outreach planner, portfolio pack, and application roadmap." },
];

const MILESTONES = [
  { n: "01", title: "Choose one service", text: "Find a VA niche that matches your interests, strengths, and the work you are willing to practise." },
  { n: "02", title: "Learn the actual workflow", text: "See which tools to open, what each tool does, which buttons matter, and how to check your work." },
  { n: "03", title: "Create proof", text: "Finish guided practice tasks and turn the best outputs into an honest, presentable portfolio." },
  { n: "04", title: "Approach clients", text: "Prepare your offer, applications, discovery-call answers, pricing questions, and follow-up routine." },
];

const NICHES = [
  { title: "Graphic Design VA", sub: "Social posts, flyers, brand kits", color: "violet", icon: "✳", tools: "Canva · Adobe Express" },
  { title: "Social Media Manager", sub: "Content calendars, publishing, reports", color: "coral", icon: "◉", tools: "Meta Business Suite · Canva" },
  { title: "E-commerce VA", sub: "Product listings, orders, inventory", color: "cyan", icon: "▦", tools: "Shopify · Google Sheets" },
  { title: "Video Editing VA", sub: "Reels, captions, short-form edits", color: "pink", icon: "▶", tools: "CapCut · DaVinci Resolve" },
  { title: "Executive Assistant", sub: "Inbox, calendar, meeting support", color: "gold", icon: "◷", tools: "Google Workspace · Notion" },
  { title: "Lead Generation VA", sub: "Prospect research, CRM, outreach", color: "blue", icon: "⌕", tools: "HubSpot · Sheets" },
  { title: "Customer Support VA", sub: "Tickets, replies, escalation", color: "cyan", icon: "✉", tools: "Gmail · Helpdesk workflows" },
  { title: "Podcast & YouTube VA", sub: "Show notes, uploads, episode assets", color: "violet", icon: "◉", tools: "Drive · Docs · Canva" },
  { title: "Recruitment VA", sub: "Applicant tracking and scheduling", color: "coral", icon: "◎", tools: "Sheets · Calendar" },
  { title: "Travel & Concierge VA", sub: "Itineraries and travel coordination", color: "gold", icon: "✈", tools: "Calendar · Sheets" },
  { title: "Online Course VA", sub: "Lesson QA and learner support", color: "blue", icon: "▤", tools: "Drive · LMS workflows" },
  { title: "Project Coordination VA", sub: "Task boards, SOPs, reporting", color: "pink", icon: "⌘", tools: "Trello · Sheets" },
];

export function Landing({ onDemo, onMicTest, onAcademy, onAccount, onPlans }: {
  onDemo: () => void;
  onMicTest: () => void;
  onAcademy: () => void;
  onAccount: () => void;
  onPlans: () => void;
}) {
  const [ready, setReady] = useState<"checking" | "ai" | "local">("checking");
  const [pref, setPref] = useState<MotionPref>(getMotionPref());

  useEffect(() => {
    getStatus().then((status) => setReady(status?.aiConfigured && !PREVIEW && status.tier === "paid" ? "ai" : "local"));
  }, []);

  return (
    <main className="landing-v35">
      <section className="v35-hero">
        <div className="v35-hero-grid" aria-hidden="true" />
        <div className="v35-hero-copy">
          <span className={`v35-status ${ready === "checking" ? "checking" : ready === "local" ? "demo" : "live"}`} role="status">
            <i /> {ready === "checking" ? "Preparing your learning studio" : ready === "ai" ? "Paid AI service configured" : "Scripted interview demo available"}
          </span>
          <p className="v35-kicker"><span /> THE VA CAREER STUDIO</p>
          <h1>From beginner<br />to <em>client-ready.</em></h1>
          <p className="v35-lede">No experience? Start with free beginner lessons and sample workflows. When you're ready, Pro guides you through every niche, portfolio project, client application, and first-interview practice.</p>
          <div className="v35-hero-actions">
            <button className="v35-btn v35-btn-primary" onClick={onAcademy}>Start learning free <Icon name="arrow" size={17} /></button>
            <button className="v35-btn v35-btn-glass" onClick={onDemo}><Icon name="play" size={16} /> Try the live interview demo</button>
          </div>
          <div className="v35-hero-meta">
            <span><Icon name="check" size={15} /> Beginner-friendly</span>
            <span><Icon name="check" size={15} /> Original lessons</span>
            <span><Icon name="check" size={15} /> Practical outputs</span>
          </div>
        </div>

        <div className="v35-hero-visual" aria-label="Animated InterviewMate learning studio emblem">
          <div className="v35-visual-glow glow-one" />
          <div className="v35-visual-glow glow-two" />
          <div className="v35-orbit orbit-one" />
          <div className="v35-orbit orbit-two" />
          <div className="v35-orbit orbit-three" />
          <div className="v35-orb-shell"><Orb state="idle" size="lg" /></div>
          <div className="v35-float-card float-learn"><span className="float-icon purple"><Icon name="book" size={16} /></span><span><b>LEARN</b><small>One step at a time</small></span><i>01</i></div>
          <div className="v35-float-card float-build"><span className="float-icon cyan"><Icon name="file" size={16} /></span><span><b>BUILD</b><small>Show what you can do</small></span><i>02</i></div>
          <div className="v35-float-card float-pitch"><span className="float-icon coral"><Icon name="mic" size={16} /></span><span><b>PITCH</b><small>Speak with confidence</small></span><i>03</i></div>
          <div className="v35-visual-caption"><span className="pulse-dot" /> YOUR NEXT CHAPTER STARTS HERE</div>
        </div>

        <div className="v35-hero-bottom">
          <div><strong>{TRACKS.length.toString().padStart(2, "0")}</strong><span>Learning paths</span></div>
          <div><strong>{TRACKS.reduce((sum, track) => sum + (track.totalLessons ?? track.lessons.length), 0).toString().padStart(2, "0")}</strong><span>Pro lessons</span></div>
          <div><strong>{TOOLKIT_OUTLINE.length.toString().padStart(2, "0")}</strong><span>Pro templates</span></div>
          <div><strong>01 → ∞</strong><span>Beginner to growth</span></div>
        </div>
      </section>

      <section className="v35-outcome-strip">
        <div><span className="outcome-mark">✦</span><p><b>Not another video playlist.</b><br /><span>A guided path from learning to doing.</span></p></div>
        <button onClick={onMicTest}><Icon name="mic" size={16} /> Test your microphone <Icon name="arrow" size={14} /></button>
      </section>

      <Reveal>
        <section className="v35-sample-section">
          <div className="v35-section-copy">
            <p className="v35-kicker"><span /> A BETTER FIRST IMPRESSION</p>
            <h2>Know what to say.<br /><em>Know what you can prove.</em></h2>
            <p>InterviewMate helps you practise answers that are clear, specific, and honest. The sample below is a fictional beginner scenario — not a real client's testimonial or a claim about your experience.</p>
            <button className="v35-text-link" onClick={onDemo}>See how interview practice works <Icon name="arrow" size={16} /></button>
          </div>
          <article className="v35-answer-card">
            <div className="v35-answer-top"><span className="v35-answer-label"><i /> FIRST CLIENT INTERVIEW</span><span className="v35-fake-pill">FICTIONAL PRACTICE</span></div>
            <p className="v35-question">“Have you handled product listings before?”</p>
            <div className="v35-answer-divider"><span>AN HONEST BEGINNER ANSWER</span></div>
            <p className="v35-answer">“I’m building this skill through a practice store project. I’ve learned how to organise product details, check titles and variations, and flag missing information instead of guessing. I can show you the sample workflow I created.”</p>
            <div className="v35-answer-foot"><span><Icon name="shield" size={15} /> No invented client history</span><span>45–60 sec answer</span></div>
          </article>
        </section>
      </Reveal>

      <Reveal>
        <section className="v35-path-section">
          <div className="v35-section-heading">
            <div><p className="v35-kicker"><span /> THE ROADMAP</p><h2>Four milestones.<br /><em>One clear direction.</em></h2></div>
            <p>We don't throw a hundred tools at a beginner. We teach the next useful action, explain why it matters, and let students practise before moving on.</p>
          </div>
          <div className="v35-milestones">
            {MILESTONES.map((item, index) => <article className={`v35-milestone milestone-${index + 1}`} key={item.n}>
              <div className="milestone-number">{item.n}<span /></div><h3>{item.title}</h3><p>{item.text}</p>
              <div className="milestone-foot"><span>{index === 0 ? "DISCOVER" : index === 1 ? "PRACTISE" : index === 2 ? "PROVE" : "CONNECT"}</span><i>↗</i></div>
            </article>)}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="v35-niche-section">
          <div className="v35-section-heading">
            <div><p className="v35-kicker"><span /> FIND YOUR SPECIALISATION</p><h2>More than one way<br />to become a <em>great VA.</em></h2></div>
            <p>Explore practical career paths, understand the tools used in each niche, and see what a beginner should learn and deliver first.</p>
          </div>
          <div className="v35-niche-grid">
            {NICHES.map((niche) => <button className={`v35-niche-card ${niche.color}`} key={niche.title} onClick={onAcademy}>
              <span className="niche-symbol">{niche.icon}</span><span className="niche-arrow"><Icon name="arrow" size={16} /></span><b>{niche.title}</b><small>{niche.sub}</small><span className="niche-tools">{niche.tools}</span>
            </button>)}
          </div>
          <button className="v35-btn v35-btn-outline" onClick={onAcademy}>Explore all {TRACKS.length} learning paths <Icon name="arrow" size={16} /></button>
        </section>
      </Reveal>

      <Reveal>
        <section className="v35-feature-section">
          <div className="v35-section-heading centered">
            <p className="v35-kicker"><span /> PRO TOOLKIT PREVIEW</p>
            <h2>Learn it. Practise it.<br /><em>Take it into the real world.</em></h2>
            <p>Every feature has a job: help a student gain a skill, prove it, explain it, or turn it into a client opportunity.</p>
          </div>
          <div className="v35-feature-grid">
            {FEATURES.map((feature, index) => <article className={`v35-feature-card feature-${index + 1}`} key={feature.title}>
              <div className="v35-feature-icon"><Icon name={feature.icon} size={21} /></div><span className="feature-tag">{feature.tag}</span><h3>{feature.title}</h3><p>{feature.text}</p>
            </article>)}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className="v35-final-cta">
          <div className="final-orb-mini"><span>IM</span><i /><b /></div>
          <p className="v35-kicker"><span /> YOUR CAREER, BUILT STEP BY STEP</p>
          <h2>You don't need to know everything.<br /><em>You need to know what to do next.</em></h2>
          <p>Start with the free lessons. Build one strong sample. Practise one client conversation. Keep moving forward.</p>
          <div className="v35-hero-actions"><button className="v35-btn v35-btn-primary" onClick={onAcademy}>Enter the VA Academy <Icon name="arrow" size={17} /></button><button className="v35-btn v35-btn-glass" onClick={onPlans}>Explore Pro membership</button></div>
        </section>
      </Reveal>

      <footer className="v35-footer">
        <div className="footer-brand"><span className="footer-logo">IM</span><span>INTERVIEWMATE <b>AI</b><small>LEARN · BUILD · GET HIRED</small></span></div>
        <div className="footer-links"><button onClick={onAcademy}>VA Academy</button><button onClick={onPlans}>Membership</button><button onClick={onAccount}>Sign in / Register</button><button onClick={onMicTest}>Microphone test</button></div>
        <div className="footer-bottom"><p>InterviewMate AI · A practical learning and interview studio.</p><div className="motion-toggle"><span>Motion</span><div className="segmented" role="group" aria-label="Animation preference">{(["auto", "full", "reduced"] as MotionPref[]).map((mode) => <button key={mode} aria-pressed={pref === mode} onClick={() => { setMotionPref(mode); setPref(mode); }}>{mode === "auto" ? "Auto" : mode === "full" ? "Full" : "Reduced"}</button>)}</div></div></div>
      </footer>
    </main>
  );
}
