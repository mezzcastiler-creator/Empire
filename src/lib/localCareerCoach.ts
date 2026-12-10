import type { AnalysisResult, ExtractResult, InterviewQuestion, Language, Materials, QuestionSet, Stage } from "../../shared/types";
import { parseResume } from "./resumeParser";
import { questionPool, resumeQuestions, type FocusKind } from "./resumeQuestions";
import { buildLocalPracticeDraft } from "../live/localCoach";

const clean = (value: string) => value.replace(/^[\s•*\-–—]+/, "").trim();
const nonEmpty = (lines: string[]) => lines.map(clean).filter((line) => line && !/^\d+[.)]?$/.test(line));

/**
 * Local-only profile organiser for the free experience. It does not send resume text to a model.
 * It copies roles, employers, dates and bullet points as written (see resumeParser.ts) and never
 * guesses job titles, dates, employers or skill levels.
 */
export function buildLocalExtract(materials: Materials): ExtractResult {
  const { profile: candidate } = parseResume(materials.resumeText);
  const experienceNote = candidate.experience.length
    ? `${candidate.experience.length} ${candidate.experience.length === 1 ? "role was" : "roles were"} read from your resume. Check each title, employer and date, and mark practice or volunteer work as practice.`
    : "No work history was found under a clear heading (such as Work Experience). Add real employment, volunteer, school or practice-project experience if you have it.";
  const jobLines = nonEmpty(materials.jobText.split(/\r?\n/)).slice(0, 24);
  const roleTitle = jobLines.find((line) => /\b(assistant|specialist|coordinator|manager|support|designer|editor|associate|administrator|virtual assistant)\b/i.test(line)) ?? "Not stated";
  const knownJobSkills = ["Google Drive", "Google Docs", "Google Sheets", "Google Calendar", "Gmail", "Microsoft Excel", "Microsoft Word", "Canva", "CapCut", "Trello", "Asana", "Notion", "Shopify", "WordPress", "HubSpot", "Zendesk", "Freshdesk", "Meta Business Suite", "Slack", "Discord", "Zoom", "Customer Support", "Email Support", "Data Entry", "Lead Generation", "Graphic Design", "Video Editing", "Social Media Management", "Podcast Operations", "CRM", "Web Research"];
  const jobSkills = knownJobSkills.filter((skill) => materials.jobText.toLowerCase().includes(skill.toLowerCase()));

  return {
    candidate: {
      ...candidate,
      headline: candidate.headline || "Please add your professional headline",
      summary: candidate.summary || "Please write a short summary using your real background, strengths, and the service you want to offer.",
    },
    job: {
      company: "Not stated",
      title: roleTitle,
      location: "",
      responsibilities: jobLines.slice(0, 12),
      qualifications: [],
      requiredSkills: jobSkills,
      niceToHave: [],
    },
    sourceNotes: [
      "LOCAL PROFILE DRAFT: Your resume text was organised in this browser. It was not sent to Gemini or another AI service.",
      experienceNote,
      "Please review every field and correct anything that is missing before using this profile in an interview. This local reader handles most resume layouts, but not every one.",
    ],
  };
}

export function buildLocalAnalysis(profile: ExtractResult): AnalysisResult {
  const c = profile.candidate;
  const j = profile.job;
  const skills = c.skills.slice(0, 8);
  const highlights = c.experience.flatMap((item) => item.highlights).slice(0, 5);
  const matches = j.requiredSkills
    .filter((required) => c.skills.some((skill) => skill.toLowerCase().includes(required.toLowerCase()) || required.toLowerCase().includes(skill.toLowerCase())))
    .map((requirement) => ({ requirement, evidence: `Your reviewed profile lists a related skill: ${c.skills.find((skill) => skill.toLowerCase().includes(requirement.toLowerCase()) || requirement.toLowerCase().includes(skill.toLowerCase())) ?? requirement}. Confirm that you can demonstrate it.` }));
  const missing = j.requiredSkills.filter((required) => !matches.some((match) => match.requirement === required));
  const strengths = [
    ...skills.map((skill) => ({ title: skill, evidence: "This skill is listed in your reviewed profile. Add a specific example or practice output before presenting it as a demonstrated strength." })),
    ...highlights.map((highlight) => ({ title: "Experience detail", evidence: highlight })),
  ].slice(0, 6);
  if (!strengths.length) strengths.push({ title: "Profile needs more evidence", evidence: "Add genuine skills, work examples, volunteer tasks, or clearly labelled practice projects in the profile editor." });

  return {
    profileSummary: c.summary || "Your profile is still a draft. Add a short summary and at least one real or clearly labelled practice example.",
    strengths,
    transferableSkills: skills.slice(0, 5).map((skill) => ({ skill, howItApplies: `Explain where you used ${skill}, what task you completed, and how you checked the result. Do not claim an advanced level unless you can demonstrate it.` })),
    alignment: {
      fitLevel: "partial",
      verdict: "This is a private, rule-based checklist—not an AI recruiter score or a hiring prediction. Compare each requirement with evidence you can actually show.",
      matches,
    },
    gaps: [
      ...missing.map((gap) => ({ gap: `No matching evidence recorded for: ${gap}`, severity: "medium" as const, howToAddress: "Practise the task with dummy data, create a labelled sample, and update your profile only after you can explain the workflow." })),
      ...(c.experience.length === 0 ? [{ gap: "Your profile has no structured experience entries yet", severity: "medium" as const, howToAddress: "Add real employment, volunteer work, school responsibilities, or self-initiated practice projects. Label practice work honestly." }] : []),
    ],
    recruiterView: {
      firstImpression: "A recruiter will need a clear service focus and examples that show what you can do. Use your portfolio to make your skills easier to evaluate.",
      concerns: ["This local review cannot verify the accuracy of your resume or the employer's requirements.", "Skills without examples may be difficult for a client to assess."],
      whatWouldImpress: ["One finished practice sample relevant to the role.", "A clear explanation of your process and quality checks.", "Honest communication about your current skill level."],
    },
    preparationPlan: [
      { action: "Choose one service and complete its beginner practice project.", why: "A finished sample gives you something concrete to discuss in an interview." },
      { action: "Add one real example for each important skill in the job post.", why: "Clients need evidence, not only a list of tools." },
      { action: "Practise your introduction and three role-specific questions aloud.", why: "Preparation helps you explain your experience clearly and honestly." },
    ],
  };
}

const q = (category: string, question: string, answer: string, keyPoints: string[], needsPersonalDetail: string): InterviewQuestion => ({
  category,
  question,
  whyAsked: "The client wants to understand how you think, communicate, and approach the work. This is a local practice framework, not a generated answer about your personal history.",
  answer,
  star: null,
  keyPoints,
  followUps: ["Can you give me a specific example?", "How would you check that the task was done correctly?"],
  needsPersonalDetail,
});

function templateQuestions(profile: ExtractResult, stage: Stage, language: Language): QuestionSet {
  const role = profile.job.title !== "Not stated" ? profile.job.title : "this VA role";
  const skill = profile.job.requiredSkills[0] ?? profile.candidate.skills[0] ?? "the main skill for this task";
  const task = profile.job.responsibilities[0] ?? "the main task in this role";
  const filipino = language === "filipino";
  const taglish = language === "taglish";
  const localLabel = filipino ? "Gamitin ang totoong halimbawa mula sa iyong trabaho, pag-aaral, volunteer work, o practice project." : taglish ? "Gamitin ang totoong example mula sa work, school, volunteer work, o practice project mo." : "Use a real example from work, school, volunteering, or a clearly labelled practice project.";

  if (stage === "behavioral") {
    return { questions: [
      q("Learning", "Tell me about a time you had to learn something new.", "Use this structure: I needed to learn [tool or task]. I started by understanding the expected result, followed a trusted guide, practised with sample information, and checked my work. I asked for help when something was unclear. [Add your real example and what you learned.]", ["Explain the task", "Describe how you learned", "Show how you checked your work"], localLabel),
      q("Priorities", "How do you manage several tasks with different deadlines?", "I list the tasks, confirm their deadlines and importance, and break large tasks into smaller actions. I keep the status updated. If two urgent tasks conflict, I ask the client which should come first instead of guessing. [Add a real example.]", ["List and prioritise tasks", "Track due dates", "Communicate conflicts early"], localLabel),
      q("Feedback", "How do you respond when a client asks you to revise your work?", "I listen to the feedback, confirm the exact change, and update the work according to the agreed brief. I check the revised output and let the client know what changed. If two instructions conflict, I ask before proceeding. [Add an example.]", ["Listen without becoming defensive", "Clarify the requested change", "Confirm the revision"], localLabel),
      q("Problem solving", "What would you do if instructions were unclear?", "I would pause before making a change that could affect the client. I would identify what is unclear, ask one focused question, and explain what I can complete while waiting. I would record the answer so I can follow the same process next time. [Add a real example.]", ["Do not guess", "Ask a focused question", "Record the decision"], localLabel),
      q("Accuracy", "Tell me about a mistake and how you corrected it.", "Choose a real, low-risk example. Explain what happened, how you noticed it, what you did to correct it, and what check you added to prevent a repeat. Do not blame another person or invent a result. [Add your actual example.]", ["Own the mistake", "Explain the correction", "Share the prevention step"], localLabel),
      q("Confidentiality", "How would you protect a client's information?", "I would use only the client's approved systems, request the minimum access needed, keep passwords and one-time codes private, and avoid copying client information into personal tools. I would report a suspected privacy issue through the client's process immediately. [Add any relevant training or experience.]", ["Use approved tools", "Protect credentials", "Report incidents promptly"], localLabel),
    ] };
  }

  return { questions: [
    q("Introduction", "Tell me about yourself.", `I am preparing for ${role}. My profile currently lists [your strongest relevant skill] and [a real example or practice project]. I enjoy work that involves [genuine interest]. I am looking for an opportunity where I can follow the team's process, communicate clearly, and keep improving. [Replace the brackets with true details.]`, ["Say which service you are learning", "Give one honest example", "Explain what kind of role you want"], localLabel),
    q("Motivation", `Why are you interested in the ${role} position?`, `I am interested because the role involves ${task}. I have started preparing by learning [relevant tool or workflow] and practising [specific task]. I would like to understand your team's process and contribute reliably while continuing to develop. [Add your genuine reason.]`, ["Connect your interest to the actual tasks", "Mention relevant preparation", "Avoid generic claims"], localLabel),
    q("Tools", `What experience do you have with ${skill}?`, `My current level with ${skill} is [beginner / comfortable / experienced—choose honestly]. I have used it for [specific task or practice output]. My next step is to follow your workflow and confirm the quality standard before working on live records. [Add the exact task you have completed.]`, ["State your real skill level", "Give one task you completed", "Explain what you still need to learn"], localLabel),
    q("Role workflow", `How would you approach this responsibility: ${task}?`, "I would first confirm the expected result, deadline, source information, and approval rules. Then I would follow the documented steps, record what I changed, check the output, and report any missing information. I would not guess or make an unauthorised decision. [Add one relevant example.]", ["Clarify the brief", "Follow the process", "Check and hand over"], localLabel),
    q("Quality", "How do you make sure your work is accurate?", "I use a checklist based on the task requirements. I compare the finished work with the approved source, check names, dates, links, and formatting, and review the final file before handoff. If something cannot be verified, I flag it rather than guessing. [Describe a real check you have used.]", ["Use a checklist", "Compare with approved source data", "Flag anything uncertain"], localLabel),
    q("First week", "What would you focus on during your first week with us?", "I would learn your tools, priorities, communication rules, and definition of a completed task. I would review the SOP or examples, ask questions about anything unclear, and complete a small task for feedback before taking on more. [Add the skill you most want to develop.]", ["Learn the client's workflow", "Confirm priorities and boundaries", "Ask for feedback early"], localLabel),
  ] };
}

const CATEGORY: Record<FocusKind, string> = {
  intro: "Introduction",
  duties: "Your experience",
  highlight: "A result on your resume",
  challenge: "Problem solving",
  career: "Career story",
  project: "Your project",
  certification: "Your training",
  education: "Your studies",
  achievement: "Your achievement",
  skill: "Skills",
  motivation: "Motivation",
  gap: "Honest gap",
  general: "Working style",
};

const BEHAVIOURAL_KINDS = new Set<FocusKind>(["highlight", "challenge", "career", "achievement"]);

/**
 * The local prep brief: questions built from the person's own resume (see resumeQuestions.ts), each with a
 * draft answer that uses the exact resume line, then the general practice questions to fill any gaps.
 */
export function buildLocalQuestions(profile: ExtractResult, stage: Stage, language: Language): QuestionSet {
  const behavioural = stage === "behavioral";
  const pool = questionPool(profile).filter((x) => (behavioural ? BEHAVIOURAL_KINDS.has(x.kind) : !BEHAVIOURAL_KINDS.has(x.kind)));
  const ordered = resumeQuestions(profile, { count: 10, seed: behavioural ? 2 : 1 }).filter((x) => pool.includes(x));
  const extra = pool.filter((x) => !ordered.includes(x));
  const picked = [...ordered, ...extra].slice(0, 6);
  const fromResume: InterviewQuestion[] = picked.map((x) => {
    const draft = buildLocalPracticeDraft(profile, x.question, language, "default", { focus: x.focus, focusKind: x.kind });
    const action = x.kind === "highlight" && x.focus[0] ? x.focus[0].replace(/^[^:]*: /, "") : "[The steps you personally took]";
    return {
      category: CATEGORY[x.kind],
      question: x.question,
      whyAsked: `${x.why} This question comes from your own resume; the draft below is made on this device, not by AI.`,
      answer: draft.answer,
      star: BEHAVIOURAL_KINDS.has(x.kind) ? { situation: "[What was happening, in one sentence]", task: "[What you needed to do]", action, result: "[The real outcome; only numbers you can back up]" } : null,
      keyPoints: draft.keyPoints,
      followUps: ["Can you give me a specific example?", "What would you do differently next time?"],
      needsPersonalDetail: "Replace every [bracket] with the truth, and check each detail against your resume.",
    };
  });
  const fill = templateQuestions(profile, stage, language).questions.filter((t) => !fromResume.some((r) => r.question === t.question));
  return { questions: [...fromResume, ...fill].slice(0, 8) };
}
