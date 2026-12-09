import { useEffect, useMemo, useRef, useState } from "react";
import type { AcademyTrack } from "../academy/catalog";
import { CopyButton, Icon } from "./ui";

export type AcademyStudioTab = "practice" | "interview" | "launch" | "videos" | "membership";

const SCENARIOS = [
  {
    title: "The overloaded client inbox", category: "Executive assistance",
    brief: "At 8:30 AM, a client has 42 unread emails. One message is from a long-term customer reporting a failed order, one is a meeting request for tomorrow, one is a newsletter, and one is a bank security alert.",
    question: "What should you do first?",
    options: ["Archive the newsletter and reply to every message in order.", "Follow the client's escalation rules for the security alert, identify the customer issue, and triage the rest by agreed priority.", "Delete all messages that look unimportant."],
    answer: 1,
    feedback: "Correct. Security-related messages and customer-impacting issues need careful triage. Follow the client's escalation rules; do not make security decisions or financial changes yourself. Then organise routine requests by priority and authority."
  },
  {
    title: "A deadline is at risk", category: "Project coordination",
    brief: "A weekly report is due in two hours. The source spreadsheet has missing figures, and the person who owns the data is offline.",
    question: "How do you protect the deadline and accuracy?",
    options: ["Estimate the missing figures so the report looks complete.", "Send the report without mentioning the gaps.", "Flag the missing data immediately, contact the agreed backup or client, and prepare the verified sections with the gap clearly labelled."],
    answer: 2,
    feedback: "Correct. Never invent data. Make the risk visible early, prepare what can be verified, and ask for an authorised decision about the incomplete section."
  },
  {
    title: "A customer requests a refund", category: "Customer support",
    brief: "A customer says their package arrived damaged and demands an immediate refund. You can see the order number, but you do not know the store's refund policy.",
    question: "What is the safest response?",
    options: ["Promise a full refund to calm the customer.", "Acknowledge the issue, collect the required evidence, check the approved policy, and route the refund decision to an authorised person.", "Tell the customer the store never refunds damaged items."],
    answer: 1,
    feedback: "Correct. Acknowledge and investigate without promising an outcome outside your authority. Keep the customer informed about the next update."
  },
  {
    title: "A prospect list looks suspicious", category: "Lead generation",
    brief: "A client asks you to create 500 leads. The source spreadsheet contains duplicate contacts, missing company details, and personal email addresses scraped from unrelated pages.",
    question: "What should you recommend?",
    options: ["Send all 500 records because the volume was requested.", "Clean duplicates, verify business relevance and source, remove unsuitable records, and confirm the client's compliant sourcing rules before outreach.", "Guess missing company names from email addresses."],
    answer: 1,
    feedback: "Correct. Quality, relevance, source transparency, and applicable privacy/platform rules matter more than raw volume. Never fabricate missing details."
  },
  {
    title: "A social post contains an unverified claim", category: "Social media",
    brief: "A draft post says a product is 'clinically proven to cure stress'. The client asks you to schedule it immediately, but no evidence or approval is attached.",
    question: "What is the best next step?",
    options: ["Schedule it because the client wrote the claim.", "Pause publication, request substantiation and authorised approval, and suggest neutral wording if the claim cannot be supported.", "Add more dramatic wording to improve engagement."],
    answer: 1,
    feedback: "Correct. Do not publish potentially misleading claims without evidence and approval. Escalate regulated or high-risk claims to the appropriate decision-maker."
  },
  {
    title: "The client asks for a password in chat", category: "Security & privacy",
    brief: "A client sends a message asking you to share your own password so a temporary contractor can log in and help finish a task.",
    question: "What should you do?",
    options: ["Share it because the client requested it.", "Decline to share personal credentials and suggest approved individual access or a password manager with limited permissions.", "Send a screenshot of your password manager."],
    answer: 1,
    feedback: "Correct. Never share your own credentials. Ask the client to provision individual access with the minimum permissions needed."
  }
];

const INTERVIEW_GROUPS = [
  { id: "starter", label: "Beginner & warm-up", questions: [
    { q: "Tell me about yourself and why you want to work as a Virtual Assistant.", why: "The interviewer is checking whether you can explain your direction clearly and connect your background to the role.", structure: "Present situation → relevant strengths → proof or practice sample → why this role.", signals: ["A clear 30–60 second introduction", "Two strengths supported by examples", "A specific reason for applying"], avoid: "Do not recite your entire life story or claim experience you do not have." },
    { q: "Why should we choose you if you are new to freelancing?", why: "The client wants to understand your reliability, learning habits, and evidence of readiness.", structure: "Acknowledge your level → show transferable skills → give a practice example → explain how you reduce risk.", signals: ["Honest experience level", "Relevant transferable skills", "A concrete sample or practice task"], avoid: "Do not apologise repeatedly or pretend to have managed clients when you have not." },
    { q: "What are your strongest skills, and which skill are you improving?", why: "This tests self-awareness and whether you can describe a realistic development plan.", structure: "Strength → evidence → current learning goal → action you are taking.", signals: ["Specific strengths", "Evidence or example", "A practical improvement plan"], avoid: "Avoid saying you have no weaknesses or that you are an expert at everything." }
  ]},
  { id: "tools", label: "Tools & workflow", questions: [
    { q: "How would you organise a client's inbox with hundreds of unread messages?", why: "They want to see a repeatable workflow, prioritisation, and respect for decision boundaries.", structure: "Clarify rules → identify urgent/sensitive items → label and prioritise → draft or escalate → report.", signals: ["Clarifies the client's rules first", "Mentions sensitive-message escalation", "Explains a maintainable label and follow-up system"], avoid: "Do not promise to reply to every message without approval rules." },
    { q: "How do you manage tasks when several deadlines happen at the same time?", why: "This checks planning, communication, and whether you surface risks early.", structure: "List commitments → compare impact/deadlines → confirm priority → break into steps → update stakeholders.", signals: ["Uses a task board or tracker", "Confirms conflicting priorities", "Communicates risks before a deadline is missed"], avoid: "Do not claim you can always finish everything regardless of workload." },
    { q: "Which tools have you used, and how do you learn a new tool?", why: "Clients want an accurate view of your current capability and your learning process.", structure: "Name tools actually used → explain task performed → describe practice/testing method → state limits honestly.", signals: ["Specific tools and tasks", "Honest skill level", "A structured learning approach"], avoid: "Do not list software you have never opened as a skill." }
  ]},
  { id: "behavioral", label: "Behavioural & STAR", questions: [
    { q: "Tell me about a time you handled a difficult customer or person.", why: "The interviewer is assessing composure, listening, judgement, and escalation.", structure: "Situation → Task → Action → Result → Learning.", signals: ["A specific situation", "Your own actions", "A realistic outcome and lesson"], avoid: "Do not insult the other person or reveal private information." },
    { q: "Describe a mistake you made and how you corrected it.", why: "This reveals accountability, communication, and process improvement.", structure: "Situation → mistake → immediate correction → communication → prevention.", signals: ["Owns the mistake", "Explains the correction", "Shows a practical prevention step"], avoid: "Do not blame others or pretend you have never made a mistake." },
    { q: "Tell me about a time you had to learn something quickly.", why: "Remote roles often require independent learning and asking for help at the right time.", structure: "Need → learning plan → practice → validation → result.", signals: ["Breaks the skill into steps", "Uses reliable learning resources", "Checks work before delivery"], avoid: "Do not claim mastery after only watching a tutorial." }
  ]},
  { id: "client", label: "Client scenarios", questions: [
    { q: "What would you do if a client gave you unclear instructions?", why: "The client wants to know whether you clarify instead of guessing.", structure: "Restate goal → ask targeted questions → confirm scope and deadline → document agreement.", signals: ["Asks concise clarifying questions", "Confirms the definition of done", "Records the agreed next step"], avoid: "Do not start a high-impact task based on assumptions." },
    { q: "How would you handle feedback that your work needs major revisions?", why: "This checks professionalism, flexibility, and ability to improve quality.", structure: "Listen → clarify examples → agree on revision priority → revise → confirm acceptance.", signals: ["Does not become defensive", "Clarifies what good looks like", "Uses feedback to improve the process"], avoid: "Do not argue before understanding the feedback." },
    { q: "What would you do if a task is outside your experience or authority?", why: "A dependable assistant recognises limits and escalates appropriately.", structure: "State what is unfamiliar → identify risk → ask for guidance or training → agree on safe next step.", signals: ["Honest about limitations", "Protects client data and outcomes", "Proposes a responsible path forward"], avoid: "Do not bluff or take unauthorised action." }
  ]},
  { id: "freelance", label: "Freelance & client calls", questions: [
    { q: "How do you decide which services to offer as a beginner VA?", why: "They want to see focus and realistic positioning rather than a generic everything-for-everyone offer.", structure: "Existing strengths → client need → practice evidence → focused service → next learning step.", signals: ["One clear service area", "A relevant work sample", "A plan to build competence"], avoid: "Do not offer regulated or specialist work you are not qualified to perform." },
    { q: "How would you approach finding your first client?", why: "This checks whether you understand targeted outreach and credibility.", structure: "Choose niche → research suitable prospects → prepare proof → send tailored outreach → track and follow up respectfully.", signals: ["Targeted prospect research", "Relevant and honest portfolio proof", "Respect for opt-outs and platform rules"], avoid: "Do not spam hundreds of people or promise guaranteed results." },
    { q: "What questions would you ask before accepting a new client project?", why: "A client wants to know whether you can scope work before agreeing to it.", structure: "Outcome → tasks and volume → tools/access → deadlines/time zone → approval boundaries → fee and terms.", signals: ["Clarifies deliverables", "Asks about access and approval", "Confirms schedule and commercial terms"], avoid: "Do not agree to vague, unlimited work." }
  ]},
  { id: "first-client", label: "Your first client interview", questions: [
    { q: "Tell me about yourself and why you chose this VA service.", why: "A first client wants to understand what you can help with and why this service makes sense for you.", structure: "Short introduction → chosen service → relevant strengths → practice proof → what you want to learn next.", signals: ["A focused service, not a list of every VA niche", "One real or clearly labelled practice example", "A natural reason for choosing the work"], avoid: "Do not read your whole resume or claim experience you do not have." },
    { q: "You are new and do not have paid client experience. Why should I trust you?", why: "The client is assessing reliability, honesty, preparation, and how you reduce the risk of hiring a beginner.", structure: "Be honest → show a relevant sample → explain your checklist and quality checks → suggest a small, clearly scoped first task.", signals: ["Owns their current experience level", "Shows evidence instead of making promises", "Offers a low-risk, measurable starting task"], avoid: "Never invent clients, testimonials, results, or years of experience." },
    { q: "How would you approach the first task I assign to you?", why: "The client wants to know whether you can turn instructions into a safe, repeatable workflow.", structure: "Confirm outcome → clarify inputs and deadline → list steps → work in a draft/test area → quality-check → send for approval.", signals: ["Asks about the definition of done", "Confirms approval boundaries", "Explains how they will report progress"], avoid: "Do not say you will just figure it out without confirming important details." },
    { q: "Which tools would you use for this work?", why: "The client is checking practical tool awareness, not whether you can name dozens of apps.", structure: "Name the task → name one suitable tool → explain the exact use → state your current skill level → describe how you will learn the client's setup.", signals: ["Tool choice matches the task", "Explains what they would do in the tool", "Distinguishes beginner practice from advanced experience"], avoid: "Do not claim expertise in software you have never used." },
    { q: "How do you decide your rate or estimate the time for a task?", why: "The client wants to understand whether you can scope work before agreeing to a fee or deadline.", structure: "Clarify volume and complexity → identify deliverables → estimate setup and review time → confirm revisions and deadline → agree the fee before starting.", signals: ["Asks about workload and expectations", "Explains assumptions in the estimate", "Confirms currency, payment timing, and scope"], avoid: "Do not invent a price before understanding the work or agree to unlimited tasks." },
    { q: "What would you do if I asked for a revision or said the work was not what I expected?", why: "The client is testing coachability, communication, and how you respond when work needs improvement.", structure: "Listen → ask for a specific example → restate the requested change → confirm priority and timing → revise → check acceptance.", signals: ["Does not become defensive", "Clarifies the expected standard", "Uses feedback to improve the process"], avoid: "Do not argue, disappear, or promise unlimited revisions without an agreement." },
    { q: "What would you like to ask me before we start working together?", why: "Good assistants clarify the work before accepting responsibility for it.", structure: "Ask about the desired result → weekly volume → tools and access → deadline/time zone → approvals → communication → first deliverable.", signals: ["Questions are specific and relevant", "Confirms boundaries and dependencies", "Ends with a clear next step"], avoid: "Do not ask only about pay while ignoring scope, workflow, and expectations." }
  ]}
];

const CHECKLIST = [
  "I can explain one VA service in plain language.",
  "I can use email, calendar, cloud files, and a task tracker for a practice workflow.",
  "I have completed at least two labelled practice projects.",
  "I can write a clear client update and ask useful questions.",
  "I have a resume and portfolio link with honest, verifiable details.",
  "I can answer common interview questions using real examples.",
  "I know how to protect passwords, private data, and client access.",
  "I can identify suspicious job offers and avoid upfront-fee scams.",
  "I have a focused application and follow-up routine.",
  "I know my availability, time zone, service boundaries, and next learning goal."
];

function PracticeLab({ isPro, onUpgrade }: { isPro: boolean; onUpgrade: () => void }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  useEffect(() => { setIndex(0); setChoice(null); setChecked(false); setScore(0); setFinished(false); }, [isPro]);
  const availableScenarios = isPro ? SCENARIOS : SCENARIOS.slice(0, 1);
  const activeIndex = Math.min(index, availableScenarios.length - 1);
  const item = availableScenarios[activeIndex];
  function check() {
    if (choice === null || checked) return;
    setChecked(true);
    if (choice === item.answer) setScore((value) => value + 1);
  }
  function next() {
    if (activeIndex === availableScenarios.length - 1) { setFinished(true); return; }
    setIndex(activeIndex + 1); setChoice(null); setChecked(false);
  }
  function restart() { setIndex(0); setChoice(null); setChecked(false); setScore(0); setFinished(false); }
  return <section className="studio-page">
    <div className="studio-intro"><span className="academy-kicker">REAL-WORLD DECISION PRACTICE</span><h2>Practice the work before a client pays for it.</h2><p>Short simulations help you practise judgement, communication, accuracy, and professional boundaries. Each scenario uses fictional information.</p></div>
    {finished ? <div className="studio-result"><div className="studio-result-orb">{score}/{availableScenarios.length}</div><div><span className="academy-kicker">PRACTICE SESSION COMPLETE</span><h3>{score === availableScenarios.length ? "Excellent judgement." : score >= 4 ? "Strong progress." : "Keep practising."}</h3><p>You answered {score} of {availableScenarios.length} available scenarios correctly. Review the explanations and repeat the scenarios until the reasoning feels natural.</p><button className="btn btn-primary" onClick={restart}>Practise again</button>{!isPro && <button className="btn btn-ghost" onClick={onUpgrade}>Unlock all 6 scenarios <Icon name="lock" size={14}/></button>}</div></div> : <div className="studio-scenario">
      <div className="studio-scenario-top"><span className="studio-chip">SCENARIO {String(activeIndex + 1).padStart(2, "0")} / {availableScenarios.length}</span><span className="studio-chip soft">{item.category}</span></div>
      <h3>{item.title}</h3><p className="studio-brief">{item.brief}</p><h4>{item.question}</h4>
      <div className="studio-options">{item.options.map((option, i) => <button key={option} className={`${choice === i ? "selected" : ""} ${checked && i === item.answer ? "is-correct" : checked && choice === i ? "is-wrong" : ""}`} onClick={() => { if (!checked) setChoice(i); }} aria-pressed={choice === i}><b>{String.fromCharCode(65 + i)}</b><span>{option}</span></button>)}</div>
      {checked && <div className={`studio-feedback ${choice === item.answer ? "good" : "needs-work"}`}><strong>{choice === item.answer ? "Good decision." : "Review the safer workflow."}</strong><p>{item.feedback}</p></div>}
      <div className="studio-actions"><span>{checked ? `${score} correct so far` : "Choose the strongest response"}</span>{checked ? <button className="btn btn-primary" onClick={next}>{activeIndex === availableScenarios.length - 1 ? "See result" : "Next scenario"}<Icon name="arrow" size={15}/></button> : <button className="btn btn-primary" disabled={choice === null} onClick={check}>Check decision</button>}</div>
    </div>}
    {!isPro && <div className="academy-pro-teaser"><div><span className="academy-kicker">PRO PRACTICE LIBRARY</span><b>5 additional client scenarios are locked.</b><p>Practise escalations, deadline risks, refund requests, lead quality, and privacy decisions with guided feedback.</p></div><button className="btn btn-primary" onClick={onUpgrade}>Unlock Practice Lab <Icon name="lock" size={14}/></button></div>}
  </section>;
}

function InterviewGym({ isPro, onUpgrade }: { isPro: boolean; onUpgrade: () => void }) {
  const visibleGroups = isPro ? INTERVIEW_GROUPS : [{ ...INTERVIEW_GROUPS[0], questions: INTERVIEW_GROUPS[0].questions.slice(0, 3) }];
  const [groupId, setGroupId] = useState(INTERVIEW_GROUPS[0].id);
  const group = visibleGroups.find((item) => item.id === groupId) ?? visibleGroups[0];
  const [questionIndex, setQuestionIndex] = useState(0);
  const activeQuestionIndex = Math.min(questionIndex, group.questions.length - 1);
  const question = group.questions[activeQuestionIndex];
  const [draft, setDraft] = useState("");
  const [review, setReview] = useState([false, false, false, false]);
  useEffect(() => { setGroupId(INTERVIEW_GROUPS[0].id); setQuestionIndex(0); setDraft(""); setReview([false, false, false, false]); }, [isPro]);
  const wordCount = draft.trim() ? draft.trim().split(/\s+/).length : 0;
  const reviewLabels = ["I answered the question directly.", "I used a real example or clearly stated that I am a beginner.", "I explained my own actions, not only what the team did.", "I included an outcome, learning, or practical next step."];
  function changeGroup(id: string) { setGroupId(id); setQuestionIndex(0); setDraft(""); setReview([false, false, false, false]); }
  function changeQuestion(next: number) { setQuestionIndex((next + group.questions.length) % group.questions.length); setDraft(""); setReview([false, false, false, false]); }
  return <section className="studio-page">
    <div className="studio-intro"><span className="academy-kicker">INTERVIEW GYM · {isPro ? INTERVIEW_GROUPS.reduce((sum, item) => sum + item.questions.length, 0) : "3 FREE SAMPLE QUESTIONS"}</span><h2>Build answers that sound like you.</h2><p>Practise one question at a time. Use the answer structure as a guide, then add details from your own experience. Do not memorise sample claims.</p></div>
    <div className="studio-filter-row">{visibleGroups.map((item) => <button key={item.id} className={`studio-filter ${groupId === item.id ? "active" : ""}`} onClick={() => changeGroup(item.id)}>{item.label}</button>)}</div>
    <div className="studio-interview-card">
      <div className="studio-scenario-top"><span className="studio-chip">QUESTION {questionIndex + 1} / {group.questions.length}</span><span className="studio-chip soft">{group.label}</span></div>
      <h3>{question.q}</h3><div className="studio-coach-note"><b>What they are listening for</b><p>{question.why}</p></div>
      <div className="studio-answer-structure"><span className="academy-kicker">ANSWER FRAMEWORK</span><p>{question.structure}</p></div>
      <label className="studio-answer-label" htmlFor="interview-answer">Your answer draft</label>
      <textarea id="interview-answer" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write your answer here. Use a real example, a practice sample, or explain honestly how you would approach the task." rows={7}/>
      <div className="studio-word-meter"><span>{wordCount} words · Aim for a clear 45–90 second answer</span><span>{wordCount > 180 ? "Consider shortening it" : wordCount < 25 ? "Add a specific example" : "Good working length"}</span></div>
      <div className="studio-self-review"><b>Self-review before you practise aloud</b>{reviewLabels.map((label, i) => <label key={label}><input type="checkbox" checked={review[i]} onChange={(event) => setReview((current) => current.map((value, n) => n === i ? event.target.checked : value))}/><span>{label}</span></label>)}</div>
      <div className="studio-feedback guide"><b>Common pitfalls</b><p>{question.avoid}</p></div>
      <div className="studio-actions"><span>{review.filter(Boolean).length}/4 self-checks completed</span><div><CopyButton text={draft} label="Copy answer"/><button className="btn btn-primary" onClick={() => changeQuestion(questionIndex + 1)}>Next question <Icon name="arrow" size={15}/></button></div></div>
    </div>
    <p className="studio-footnote">Tip: practise speaking your answer naturally. The goal is not to sound scripted; it is to make your real experience easy to understand.</p>
    {!isPro && <div className="academy-pro-teaser"><div><span className="academy-kicker">PRO INTERVIEW LIBRARY</span><b>Unlock 20+ additional questions and guided client-call practice.</b><p>Includes behavioural questions, tool demonstrations, salary conversations, difficult client situations, first-client discovery calls, and structured self-review.</p></div><button className="btn btn-primary" onClick={onUpgrade}>Unlock Interview Gym <Icon name="lock" size={14}/></button></div>}
  </section>;
}

function Launchpad({ isPro, onUpgrade }: { isPro: boolean; onUpgrade: () => void }) {
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("General Virtual Assistance");
  const [client, setClient] = useState("small business owners");
  const [strengths, setStrengths] = useState("organisation, clear communication, and follow-through");
  const [tools, setTools] = useState("Google Workspace, Trello, and Canva (practice level)");
  const [proof, setProof] = useState("a self-initiated practice project");
  const [availability, setAvailability] = useState("Part-time · Manila time");
  const [checks, setChecks] = useState<boolean[]>(() => { try { const raw = localStorage.getItem("interviewmate.launchpad.checks.v1"); const value = raw ? JSON.parse(raw) : []; return CHECKLIST.map((_, i) => Boolean(value[i])); } catch { return CHECKLIST.map(() => false); } });
  const [outputTab, setOutputTab] = useState<"offer" | "outreach" | "portfolio">("offer");
  const ready = checks.filter(Boolean).length;
  const offer = `${name.trim() || "[Your name]"} | ${niche}\n\nI help ${client || "[client type]"} stay organised and keep recurring work moving. My strengths include ${strengths || "[your strengths]"}.\n\nPRACTICE-READY SUPPORT\n• [Deliverable 1 — define a specific output]\n• [Deliverable 2 — define frequency or volume]\n• [Deliverable 3 — define the quality check]\n\nTOOLS: ${tools || "[tools you genuinely know]"}\nPROOF: ${proof || "[real work sample or clearly labelled concept]"}\nAVAILABILITY: ${availability || "[schedule and time zone]"}\n\nI confirm the scope, access, approval rules, and definition of done before starting. I do not claim experience or results I cannot verify.`;
  const outreach = `Subject: Support with [specific workflow]\n\nHi [Name],\n\nI noticed [verified observation about the business]. I support ${client || "business owners"} with ${niche.toLowerCase()} and may be able to help with [specific task connected to that observation].\n\nMy strengths include ${strengths || "[relevant strengths]"}. Here is a relevant example: ${proof || "[portfolio sample]"}.\n\nWould you be open to a short conversation about your current workflow and priorities?\n\nBest,\n${name.trim() || "[Your name]"}\n${availability}`;
  const portfolio = `PRACTICE PORTFOLIO PROJECT\n\nBusiness: Fictional [business type]\nService focus: ${niche}\nProblem: [A realistic, clearly described workflow problem]\nDeliverables: 1) [Working sample] 2) [SOP or checklist] 3) [Client-facing handoff]\nTools: ${tools}\nQuality checks: [Accuracy] [Privacy] [Naming and handoff]\nLabel: SELF-INITIATED CONCEPT PROJECT — NOT PAID CLIENT WORK\nReflection: [What you learned and what you would improve with real client feedback]`;
  const output = outputTab === "offer" ? offer : outputTab === "outreach" ? outreach : portfolio;
  function toggleCheck(index: number, checked: boolean) { const next = checks.map((value, i) => i === index ? checked : value); setChecks(next); try { localStorage.setItem("interviewmate.launchpad.checks.v1", JSON.stringify(next)); } catch { /* Local progress remains available for this visit. */ } }
  if (!isPro) return <section className="studio-page">
    <div className="studio-intro"><span className="academy-kicker">CLIENT LAUNCHPAD · PRO</span><h2>Turn your skills into a client-ready offer.</h2><p>Build a focused service package, tailored outreach, an honest portfolio case study, and a 30-day application plan. The free preview shows the deliverables; Pro unlocks the editable builder.</p></div>
    <div className="academy-launch-preview"><div><span className="academy-kicker">WHAT YOU WILL BUILD</span><h3>Your first client application pack</h3><ul><li>A niche-specific service offer with clear deliverables.</li><li>A personalised outreach message with a verified observation.</li><li>A portfolio brief that labels practice work honestly.</li><li>A readiness checklist and 30-day action roadmap.</li></ul></div><pre>{`SERVICE OFFER
Who I help: [Client type]
Problem: [Specific workflow]
Deliverables: [3 measurable outputs]
Proof: [Honest sample]

OUTREACH
Hi [Name], I noticed [verified observation]...

PORTFOLIO
Label: Self-initiated concept project`}</pre></div>
    <button className="btn btn-primary" onClick={onUpgrade}>Unlock Client Launchpad <Icon name="lock" size={14}/></button>
  </section>;
  return <section className="studio-page">
    <div className="studio-intro"><span className="academy-kicker">CLIENT-READY WORKSHOP</span><h2>Turn your skills into a clear first offer.</h2><p>Build a starter service offer, a tailored outreach draft, and an honest portfolio brief. Everything is generated in your browser; nothing is sent to a prospect.</p></div>
    <div className="launch-layout">
      <div className="launch-form">
        <div className="studio-field"><label htmlFor="launch-name">Your name or professional name</label><input id="launch-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Alex Rivera"/></div>
        <div className="studio-field"><label htmlFor="launch-niche">Service focus</label><select id="launch-niche" value={niche} onChange={(e) => setNiche(e.target.value)}>{["General Virtual Assistance","Executive Assistance","Customer Support","Social Media Management","E-commerce Operations","Lead Generation","Project Coordination","Content & Email Marketing","Real Estate Administration","AI & No-Code Automation"].map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="studio-field"><label htmlFor="launch-client">Who would you like to support?</label><input id="launch-client" value={client} onChange={(e) => setClient(e.target.value)}/></div>
        <div className="studio-field"><label htmlFor="launch-strengths">Your genuine strengths</label><textarea id="launch-strengths" value={strengths} onChange={(e) => setStrengths(e.target.value)} rows={2}/></div>
        <div className="studio-field"><label htmlFor="launch-tools">Tools you genuinely know</label><input id="launch-tools" value={tools} onChange={(e) => setTools(e.target.value)}/></div>
        <div className="studio-field"><label htmlFor="launch-proof">Your proof or sample</label><input id="launch-proof" value={proof} onChange={(e) => setProof(e.target.value)}/></div>
        <div className="studio-field"><label htmlFor="launch-availability">Availability and time zone</label><input id="launch-availability" value={availability} onChange={(e) => setAvailability(e.target.value)}/></div>
      </div>
      <div className="launch-output">
        <div className="studio-filter-row">{(["offer", "outreach", "portfolio"] as const).map((item) => <button key={item} className={`studio-filter ${outputTab === item ? "active" : ""}`} onClick={() => setOutputTab(item)}>{item === "offer" ? "Service offer" : item === "outreach" ? "Outreach draft" : "Portfolio brief"}</button>)}</div>
        <pre>{output}</pre><CopyButton text={output} label="Copy this draft"/>
        <p className="studio-footnote">Review every placeholder and replace it with accurate details before sending or publishing. Do not present a practice project as paid client work.</p>
      </div>
    </div>
    <div className="readiness-card"><div className="readiness-heading"><div><span className="academy-kicker">YOUR CLIENT-READY CHECKLIST</span><h3>Build proof, not just confidence.</h3></div><strong>{ready}/{CHECKLIST.length}</strong></div><div className="readiness-bar"><i style={{ width: `${ready / CHECKLIST.length * 100}%` }}/></div><div className="readiness-checks">{CHECKLIST.map((item, i) => <label key={item}><input type="checkbox" checked={checks[i]} onChange={(e) => toggleCheck(i, e.target.checked)}/><span>{item}</span></label>)}</div><p className="studio-footnote">This is a self-check, not a certification or a promise of employment. Your readiness depends on the quality of your work and the requirements of each role.</p></div>
    <div className="roadmap-card"><div><span className="academy-kicker">A PRACTICAL 30-DAY STARTER PLAN</span><h3>From learning to first applications.</h3><p>Adjust the pace to your schedule. The goal is to produce evidence of skill, not rush into applying before you are ready.</p></div><div className="roadmap-weeks"><article><span>WEEK 01</span><b>Build your foundations</b><p>Choose one VA path. Practise email, calendar, files, task tracking, and professional updates.</p><small>Output: one completed workflow exercise.</small></article><article><span>WEEK 02</span><b>Choose a service</b><p>Study one niche, map a client workflow, and practise with dummy data and free tools.</p><small>Output: a repeatable checklist or SOP.</small></article><article><span>WEEK 03</span><b>Create honest proof</b><p>Complete two small practice projects and write concise case studies labelled as concept work.</p><small>Output: two portfolio samples.</small></article><article><span>WEEK 04</span><b>Prepare and apply</b><p>Practise interview answers, tailor applications, verify employers, and track follow-ups respectfully.</p><small>Output: a focused application pack.</small></article></div><p className="studio-footnote">This plan is a learning framework, not a guarantee of getting a client within 30 days. Hiring timelines and outcomes vary.</p></div>
  </section>;
}

function VideoClassroom({ onOpenLesson, tracks, isPro, onUpgrade }: { onOpenLesson: (trackId: string, lessonId: string) => void; tracks: AcademyTrack[]; isPro: boolean; onUpgrade: () => void }) {
  const availableTracks = tracks;
  const [trackQuery, setTrackQuery] = useState("");
  const visibleTracks = availableTracks.filter((item) => `${item.title} ${item.category}`.toLowerCase().includes(trackQuery.trim().toLowerCase()));
  const [trackId, setTrackId] = useState(availableTracks[0]?.id ?? "");
  const initialTrack = availableTracks.find((item) => item.id === trackId) ?? availableTracks[0];
  const [lessonId, setLessonId] = useState(initialTrack.lessons[0]?.id ?? "");
  const track = availableTracks.find((item) => item.id === trackId) ?? availableTracks[0];
  const lesson = track.lessons.find((item) => item.id === lessonId) ?? track.lessons[0];
  const scenes = lesson.sections;
  const [sceneIndex, setSceneIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [voiceAvailable, setVoiceAvailable] = useState(false);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizChecked, setQuizChecked] = useState(false);
  const scene = scenes[Math.min(sceneIndex, scenes.length - 1)];
  const progress = Math.round(((sceneIndex + 1) / scenes.length) * 100);
  const playerRef = useRef<HTMLDivElement>(null);
  const didMount = useRef(false);
  useEffect(() => {
    if (!didMount.current) { didMount.current = true; return; }
    playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [trackId, lessonId]);

  useEffect(() => {
    setVoiceAvailable(typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
    return () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); };
  }, []);

  function selectTrack(id: string) {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    const nextTrack = availableTracks.find((item) => item.id === id) ?? availableTracks[0];
    setTrackId(id);
    setLessonId(nextTrack.lessons[0]?.id ?? "");
    setSceneIndex(0);
    setQuizChoice(null);
    setQuizChecked(false);
  }
  function selectLesson(id: string) {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setLessonId(id);
    setSceneIndex(0);
    setQuizChoice(null);
    setQuizChecked(false);
  }
  function speakScene() {
    if (!voiceAvailable || !scene) return;
    window.speechSynthesis.cancel();
    const narration = `${scene.heading}. ${scene.body} ${(scene.bullets ?? []).join(". ")}`;
    const utterance = new SpeechSynthesisUtterance(narration);
    utterance.rate = 0.94;
    utterance.pitch = 1;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }
  function toggleNarration() {
    if (!voiceAvailable) return;
    if (speaking) {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
      else window.speechSynthesis.pause();
    } else speakScene();
  }
  function changeScene(next: number) {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
    setSceneIndex(Math.max(0, Math.min(next, scenes.length - 1)));
    setQuizChoice(null);
    setQuizChecked(false);
  }
  return <section className="studio-page original-classroom">
    <div className="studio-intro"><span className="academy-kicker">INTERVIEWMATE ORIGINAL CLASSROOM</span><h2>Start at the beginning. Follow every step.</h2><p>Choose any path, then select the exact lesson you want to learn. Every walkthrough uses our original examples, tool lists, beginner steps, and practice tasks. Turn on your device's voice narration for a spoken guide.</p></div>
    <div className="original-classroom-layout">
      <aside className="classroom-library"><div className="classroom-library-heading"><span>START A WALKTHROUGH</span><small>{isPro ? "88 GUIDED LESSONS" : "FREE SAMPLE WALKTHROUGHS"}</small></div>
        <label className="classroom-search"><Icon name="search" size={14}/><input value={trackQuery} onChange={(event) => setTrackQuery(event.target.value)} placeholder="Search a VA niche…" aria-label="Search original classes"/></label>
        {visibleTracks.map((item) => <button key={item.id} className={`classroom-track ${item.id === trackId ? "active" : ""}`} onClick={() => selectTrack(item.id)}><span className="classroom-track-number">{String(availableTracks.findIndex((trackItem) => trackItem.id === item.id) + 1).padStart(2, "0")}</span><span><b>{item.title}</b><small>{item.totalLessons ?? item.lessons.length} lessons · {isPro ? "full course" : "sample preview"} · {item.category}</small></span><Icon name="arrow" size={15}/></button>)}
        {visibleTracks.length === 0 && <p className="classroom-no-results">No learning paths match that search.</p>}
        <div className="classroom-lesson-picker"><span>{isPro ? `LESSONS IN THIS PATH · ${track.lessons.length}` : `FREE PREVIEW · ${track.lessons.length} OF ${track.totalLessons ?? track.lessons.length} LESSONS`}</span>{track.lessons.map((item, index) => <button key={item.id} className={item.id === lesson.id ? "active" : ""} onClick={() => selectLesson(item.id)}><b>{String(index + 1).padStart(2, "0")}</b><span>{item.title}</span></button>)}{!isPro && (track.totalLessons ?? track.lessons.length) > track.lessons.length && <button className="classroom-locked-lessons" onClick={onUpgrade}><Icon name="lock" size={14}/> {((track.totalLessons ?? track.lessons.length) - track.lessons.length)} more lessons · Pro</button>}</div>
      </aside>
      <div className="classroom-player-column" ref={playerRef}>
        <div className="classroom-screen">
          <div className="classroom-screen-top"><span><i/> ORIGINAL LESSON</span><span>{String(sceneIndex + 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}</span></div>
          <div className="classroom-screen-art"><div className="classroom-screen-orbit orbit-a"/><div className="classroom-screen-orbit orbit-b"/><div className="classroom-screen-core"><span>{String(sceneIndex + 1).padStart(2, "0")}</span><small>FIELD GUIDE</small></div><div className="classroom-scene-tag">{track.category.toUpperCase()}</div></div>
          <div className="classroom-screen-copy"><span className="academy-kicker">SCENE {sceneIndex + 1} · {lesson.title.toUpperCase()}</span><h3>{scene.heading}</h3><p>{scene.body}</p>{scene.bullets && <ul>{scene.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}</div>
          <div className="classroom-player-controls"><div className="classroom-progress"><i style={{ width: `${progress}%` }}/></div><div className="classroom-control-row"><span>{progress}% of this walkthrough</span><div><button className="classroom-control secondary" onClick={() => changeScene(sceneIndex - 1)} disabled={sceneIndex === 0}>Previous</button><button className="classroom-control" onClick={toggleNarration} disabled={!voiceAvailable}><Icon name={speaking ? "stop" : "volume"} size={14}/>{!voiceAvailable ? "Voice unavailable" : speaking ? "Pause voice" : "Listen"}</button><button className="classroom-control next" onClick={() => changeScene(sceneIndex + 1)} disabled={sceneIndex === scenes.length - 1}>Next scene <Icon name="arrow" size={14}/></button></div></div></div>
        </div>
        <div className="classroom-task"><div><span className="academy-kicker">YOUR TURN</span><h3>Practice what you just learned.</h3><p>{lesson.exercise}</p><button className="classroom-full-lesson" onClick={() => onOpenLesson(track.id, lesson.id)}>Open full lesson and mark progress <Icon name="arrow" size={14}/></button></div><span className="classroom-task-badge"><Icon name="file" size={15}/> PRACTICE OUTPUT</span></div>
        <div className="classroom-knowledge"><span className="academy-kicker">QUICK KNOWLEDGE CHECK</span><h3>{lesson.quiz.question}</h3><div className="classroom-quiz-options">{lesson.quiz.options.map((option, index) => <button key={option} className={`${quizChoice === index ? "selected" : ""} ${quizChecked && index === lesson.quiz.answer ? "correct" : quizChecked && quizChoice === index ? "wrong" : ""}`} onClick={() => { if (!quizChecked) setQuizChoice(index); }}><b>{String.fromCharCode(65 + index)}</b><span>{option}</span></button>)}</div>{quizChecked && <div className={`classroom-quiz-feedback ${quizChoice === lesson.quiz.answer ? "good" : "needs-work"}`}><b>{quizChoice === lesson.quiz.answer ? "That's right." : "Review the lesson and try again."}</b><p>{lesson.quiz.explanation}</p></div>}<button className="btn btn-primary" disabled={quizChoice === null} onClick={() => setQuizChecked(true)}>{quizChecked ? "Answer checked" : "Check my answer"}</button></div>
      </div>
    </div>
    {!isPro && <div className="academy-pro-teaser"><div><span className="academy-kicker">FULL ORIGINAL CLASSROOM</span><b>Unlock all 88 guided lessons, full niche demonstrations, and complete practice tasks.</b><p>The free plan lets you sample the teaching format. Pro opens every step-by-step lesson and the full tool-by-tool workflow.</p></div><button className="btn btn-primary" onClick={onUpgrade}>Unlock all lessons <Icon name="lock" size={14}/></button></div>}
    <p className="studio-footnote">Narration uses your browser's built-in text-to-speech voice when supported. It is not a pre-recorded human video. The lesson text, examples, scene order, and practice task are original InterviewMate materials; no YouTube account or external video is required.</p>
  </section>;
}

function Membership() {
  return <section className="studio-page">
    <div className="studio-intro"><span className="academy-kicker">MEMBERSHIP & ACCOUNT</span><h2>Start free. Upgrade when you need more.</h2><p>Once the site owner connects Supabase, create an account from the main navigation to save progress, manage membership, and use secure checkout. Pro access is only activated after a verified payment notification.</p></div>
    <div className="membership-grid">
      <article className="membership-card free"><span className="studio-chip">FREE ACCESS</span><h3>Free Studio</h3><p className="membership-price">₱0 <small>/ forever</small></p><ul><li>First 3 Start Here beginner lessons</li><li>One sample lesson in each VA niche</li><li>One practice scenario and 3 sample interview questions</li><li>3 starter templates and a classroom preview</li><li>Microphone hardware/speech test and fictional interview demo</li></ul><div className="membership-state"><Icon name="check" size={16}/> Available without payment</div></article>
      <article className="membership-card pro"><span className="studio-chip gold">MEMBERSHIP</span><h3>InterviewMate Pro</h3><p className="membership-price">From ₱399 <small>/ 30-day access</small></p><ul><li>All 34 VA career paths and all 88 guided lessons</li><li>Full original classroom and every niche workflow</li><li>Complete Practice Lab and Interview Gym</li><li>Client Launchpad, all 31 templates, and portfolio builders</li><li>Live interview copilot with automatic question detection and local profile-based answer coach</li><li>Evidence-checked answer drafts based on your reviewed profile</li><li>Optional Gemini-powered resume analysis and generative answers when paid AI is configured</li><li>Cloud-synced learning progress and account benefits</li></ul><div className="membership-state pending"><Icon name="lock" size={16}/> Requires account and verified checkout</div></article>
    </div>
    <div className="studio-feedback guide"><b>Payment transparency</b><p>PayMongo Hosted Checkout shows only the methods enabled for the merchant. One QR Ph checkout can be scanned using supported apps including GCash, Maya, GoTyme, and participating banks. Separate GCash or Maya wallet buttons require merchant eligibility and activation. QR Ph payments are prepaid; automatic recurring charges are not enabled. See the membership window for current payment availability.</p></div>
  </section>;
}

export function AcademyStudio({ tab, onOpenLesson, tracks, isPro, onUpgrade }: { tab: AcademyStudioTab; onOpenLesson: (trackId: string, lessonId: string) => void; tracks: AcademyTrack[]; isPro: boolean; onUpgrade: () => void }) {
  const title = useMemo(() => ({ practice: "Practice Lab", interview: "Interview Gym", launch: "Client Launchpad", videos: "Original Classroom", membership: "Membership" }[tab]), [tab]);
  return <div className="academy-studio" aria-label={title}>
    {tab === "practice" && <PracticeLab isPro={isPro} onUpgrade={onUpgrade}/>}
    {tab === "interview" && <InterviewGym isPro={isPro} onUpgrade={onUpgrade}/>}
    {tab === "launch" && <Launchpad isPro={isPro} onUpgrade={onUpgrade}/>}
    {tab === "videos" && <VideoClassroom onOpenLesson={onOpenLesson} tracks={tracks} isPro={isPro} onUpgrade={onUpgrade}/> }
    {tab === "membership" && <Membership/>}
  </div>;
}
