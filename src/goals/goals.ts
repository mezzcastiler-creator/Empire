// Job goals: one workspace per job the person is preparing for. Each goal keeps its own job
// description, resume, documents, checklist, practice and reports, so one application never
// borrows details from another.
//
// Everything is saved in this browser only (localStorage). Nothing here is sent to a server or an
// AI. A resume is saved only when the person ticks "Save my resume with this goal", and only after
// the name, emails, phone numbers, IDs, addresses and links are masked.

import type { QuestionType } from "../../shared/coach";
import type { ExtractResult } from "../../shared/types";
import { LIMITS } from "../../shared/types";
import { buildLocalExtract } from "../lib/localCareerCoach";
import { resumeQuestions } from "../lib/resumeQuestions";
import { guessName, redact } from "../lib/redact";
import { loadDebriefs, saveDebriefs } from "../coach/debrief";
import { unlinkGoal } from "../coach/history";

export const GOALS_KEY = "interviewmate.goals.v1";
export const GOAL_LIMITS = { goals: 12, title: 90, company: 90, url: 400, docs: 10, docName: 80, docChars: 10000, notes: 4000 } as const;

export const GOAL_STATUSES = ["Preparing", "Applied", "Interviewing", "Offer", "Closed"] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export interface GoalDoc { id: string; name: string; text: string; at: string }

export interface JobGoal {
  id: string;
  title: string;
  company: string;
  jobUrl: string;
  jobText: string;
  /** Masked resume text, kept only when the person chose to save it with this goal. */
  resume: { text: string; fileName?: string; masked: number } | null;
  status: GoalStatus;
  notes: string;
  docs: GoalDoc[];
  checklist: Record<string, boolean>;
  /** The Application Tracker entry made from this goal, if any. */
  applicationId?: string;
  createdAt: string;
  updatedAt: string;
}

/** Prep materials: things a person can do before the interview, each checked off by hand. */
export const PREP_CHECKLIST = [
  { id: "company", label: "Read the company's website and recent posts" },
  { id: "stories", label: "Prepare three true stories (STAR) from your work, school or practice projects" },
  { id: "proof", label: "Have one portfolio sample or practice project ready to share" },
  { id: "rate", label: "Know your rate or salary range, and your lowest acceptable number" },
  { id: "questions", label: "Write three questions to ask them" },
  { id: "setup", label: "Test your microphone, camera and internet" },
] as const;

/** Skills a VA job post often asks for, and the Academy path that teaches each one. */
export const SKILL_MAP: { name: string; match: RegExp; track: string }[] = [
  { name: "Google Sheets or Excel", match: /google sheets|spreadsheets?|\bexcel\b/i, track: "google-workspace" },
  { name: "Google Docs or Word", match: /google docs|microsoft word|\bms word\b/i, track: "google-workspace" },
  { name: "Google Drive and file organising", match: /google drive|file (management|organi[sz])|dropbox/i, track: "google-workspace" },
  { name: "Email management", match: /email management|inbox|gmail|outlook/i, track: "executive-assistant" },
  { name: "Calendar and scheduling", match: /calendar|scheduling|appointments?/i, track: "executive-assistant" },
  { name: "Canva", match: /canva/i, track: "canva-design-va" },
  { name: "Graphic design", match: /graphic design|photoshop|illustrator|figma/i, track: "canva-design-va" },
  { name: "Video editing", match: /video edit|capcut|premiere pro|davinci|\breels\b/i, track: "short-video-editing-va" },
  { name: "Social media management", match: /social media|instagram|facebook|tiktok|meta business/i, track: "social-media" },
  { name: "Content and caption writing", match: /content writ|copywrit|blog posts?|captions?/i, track: "content-email" },
  { name: "Customer support", match: /customer (support|service)|tickets?|helpdesk|zendesk|freshdesk|live chat/i, track: "customer-support" },
  { name: "Lead generation", match: /lead gen|prospect|cold (email|outreach)|appointment setting/i, track: "lead-generation" },
  { name: "CRM", match: /\bcrm\b|hubspot|salesforce|pipedrive|gohighlevel|go high level/i, track: "crm-email-va" },
  { name: "Email marketing", match: /mailchimp|klaviyo|email marketing|newsletters?/i, track: "crm-email-va" },
  { name: "E-commerce stores", match: /shopify|e-?commerce|product listings?|woocommerce/i, track: "ecommerce" },
  { name: "Online marketplaces", match: /amazon|etsy|ebay|lazada|shopee/i, track: "amazon-marketplace-va" },
  { name: "Data entry", match: /data entry|encoding|data cleaning|data cleanup/i, track: "data-research-va" },
  { name: "Web research", match: /web research|online research|market research|research skills/i, track: "data-research-va" },
  { name: "Bookkeeping support", match: /bookkeep|quickbooks|\bxero\b|invoic/i, track: "bookkeeping-support" },
  { name: "Project management tools", match: /trello|asana|clickup|monday\.com|notion|project management/i, track: "project-coordination" },
  { name: "Real estate admin", match: /real estate|\bmls\b|property listings?|realtor/i, track: "real-estate" },
  { name: "WordPress", match: /wordpress/i, track: "wordpress-support-va" },
  { name: "Automation tools", match: /zapier|make\.com|automation/i, track: "automation-va" },
  { name: "Written English", match: /written english|excellent english|english (communication|skills)|grammar/i, track: "remote-communication" },
  { name: "Phone calls and spoken English", match: /spoken english|phone (support|calls)|verbal communication|cold call/i, track: "remote-communication" },
  { name: "Time management", match: /time management|meet deadlines|deadline-driven|multitask/i, track: "va-foundations" },
  { name: "Attention to detail", match: /attention to detail|detail[- ]oriented/i, track: "va-foundations" },
  { name: "Recruitment support", match: /recruit|applicant tracking|candidate sourcing|hr admin/i, track: "recruitment-hr-va" },
];

export interface GoalSkill { name: string; track: string; inResume: boolean }

/** Skills the job post asks for, and whether the saved resume mentions each one. */
export function goalSkills(goal: Pick<JobGoal, "jobText" | "resume">): GoalSkill[] {
  const job = goal.jobText;
  const resume = goal.resume?.text ?? "";
  return SKILL_MAP.filter((skill) => skill.match.test(job)).map((skill) => ({ name: skill.name, track: skill.track, inResume: Boolean(resume) && skill.match.test(resume) }));
}

export interface GoalQuestion { id: string; text: string; type: QuestionType; from: "job" | "resume" | "standard" | "gap"; why: string; lookFor: string }

const hash = (text: string) => {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

/** "Email management" → "email management"; names of products stay capitalised. */
const skillPhrase = (name: string) => (/^(Google|Canva|CRM|WordPress|Excel)\b/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

const ACTION = /^(manage|handle|prepare|respond|reply|schedule|create|update|organi[sz]e|maintain|coordinate|research|answer|track|monitor|post|edit|design|process|support|assist|book|follow up|draft|write|build|clean|enter|upload|send)/i;

/** Duty lines from the job post ("Manage the CEO's inbox"), cleaned of bullets. */
export function jobDuties(jobText: string, limit = 4): string[] {
  const lines = jobText.split(/\r?\n/).map((line) => line.replace(/^[\s•*\-–—·\d.)]+/, "").trim()).filter((line) => line.length >= 12 && line.length <= 140);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const line of lines) {
    const key = line.toLowerCase();
    if (!ACTION.test(line) || seen.has(key)) continue;
    seen.add(key);
    out.push(line.replace(/[.;:,]+$/, ""));
    if (out.length >= limit) break;
  }
  return out;
}

/** A resume profile built on this device, used only to write questions about the person's own roles. */
export function goalProfile(goal: Pick<JobGoal, "jobText" | "resume">): ExtractResult | null {
  if (!goal.resume?.text.trim()) return null;
  return buildLocalExtract({ resumeText: goal.resume.text, jobText: goal.jobText, extraSources: [] });
}

/** Practice questions for this goal only: from its own job post and its own resume. */
export function goalQuestions(goal: JobGoal): GoalQuestion[] {
  const who = goal.company.trim() || "this company";
  const role = goal.title.trim() || "this role";
  const out: GoalQuestion[] = [];
  const add = (q: Omit<GoalQuestion, "id">) => {
    if (out.some((item) => item.text === q.text)) return;
    out.push({ ...q, id: hash(q.text) });
  };
  add({ text: "Tell me about yourself.", type: "intro", from: "standard", why: "Almost every interview starts here.", lookFor: `Who you are now, what you can do, and why ${role} is the next step. About one minute.` });
  add({ text: `Why do you want to work with ${who} as ${/^(a|an|the)\s/i.test(role) ? role : `a ${role}`}?`, type: "hr", from: "standard", why: "They want to know you chose this job on purpose.", lookFor: "Something specific about this company or job, and how your skills help them." });
  const skills = goalSkills(goal);
  for (const skill of skills.slice(0, 5)) {
    add({ text: `Tell me about your experience with ${skillPhrase(skill.name)}.`, type: "technical", from: "job", why: `The job post asks for ${skill.name}.`, lookFor: "One real example: what you made or did, the tool, and how you checked it. If it was a practice project, say so." });
  }
  for (const duty of jobDuties(goal.jobText)) {
    add({ text: `This role includes: "${duty}". How would you handle that?`, type: "situational", from: "job", why: "It's one of the duties in the job post.", lookFor: "Clear steps from start to finish, how you'd check quality, and when you'd update the client." });
  }
  const gap = skills.find((skill) => !skill.inResume);
  if (gap && goal.resume) {
    add({ text: `The job asks for ${gap.name}, and it isn't on your resume. What would you say?`, type: "hr", from: "gap", why: "Your resume doesn't mention a skill the job asks for. Interviewers notice that.", lookFor: "An honest answer: what you know so far, how you're learning it, and a related thing you've done. Never claim experience you don't have." });
  }
  const profile = goalProfile(goal);
  if (profile) {
    for (const q of resumeQuestions(profile, { count: 4, seed: 7 })) {
      add({ text: q.question, type: q.behavioural ? "behavioral" : q.kind === "intro" ? "intro" : "hr", from: "resume", why: q.why, lookFor: "Use what's really on your resume, in your own words." });
    }
  }
  return out.slice(0, 14);
}

/** A short stand-in for a goal's practice and report history (filled in by the coach). */
export interface GoalPractice { answers: number; average: number | null; reports: number }

export interface Readiness {
  score: number;
  band: string;
  parts: { id: string; label: string; got: number; max: number; note: string }[];
}

/**
 * A coaching estimate of how prepared the person is for this one job. It counts preparation the
 * person has done; it does not and cannot predict whether they will be hired.
 */
export function goalReadiness(goal: JobGoal, practice: GoalPractice): Readiness {
  const skills = goalSkills(goal);
  const covered = skills.filter((skill) => skill.inResume).length;
  const done = PREP_CHECKLIST.filter((item) => goal.checklist[item.id]).length;
  const parts = [
    { id: "job", label: "Job description", got: goal.jobText.trim().length >= 80 ? 10 : 0, max: 10, note: goal.jobText.trim().length >= 80 ? "Added" : "Paste the full job post" },
    { id: "resume", label: "Resume", got: goal.resume ? 10 : 0, max: 10, note: goal.resume ? "Saved with this goal" : "Not saved with this goal" },
    { id: "skills", label: "Skills the job asks for", got: skills.length ? Math.round((covered / skills.length) * 25) : 0, max: 25, note: skills.length ? `${covered} of ${skills.length} found in your resume` : "No skills found in the job post yet" },
    { id: "practice", label: "Practice answers for this job", got: Math.round((Math.min(practice.answers, 6) / 6) * 25), max: 25, note: `${practice.answers} answered` },
    { id: "quality", label: "Answer quality", got: practice.average === null ? 0 : Math.round((practice.average / 100) * 15), max: 15, note: practice.average === null ? "No scores yet" : `Average ${practice.average}/100` },
    { id: "prep", label: "Prep checklist", got: Math.round((done / PREP_CHECKLIST.length) * 15), max: 15, note: `${done} of ${PREP_CHECKLIST.length} done` },
  ];
  const score = Math.max(0, Math.min(100, parts.reduce((sum, part) => sum + part.got, 0)));
  const band = score >= 85 ? "Well prepared" : score >= 65 ? "Nearly ready" : score >= 35 ? "Building up" : "Just started";
  return { score, band, parts };
}

export type NextAction = { text: string; kind: "job" | "resume" | "lesson" | "practice" | "checklist" | "tracker"; track?: string };

/** The next few things to do for this goal, most useful first. */
export function goalNextSteps(goal: JobGoal, practice: GoalPractice): NextAction[] {
  const out: NextAction[] = [];
  if (goal.jobText.trim().length < 80) out.push({ text: "Paste the full job description so the questions and skills match this job.", kind: "job" });
  if (!goal.resume) out.push({ text: "Add your resume to this goal to get questions about your own experience.", kind: "resume" });
  const gaps = goalSkills(goal).filter((skill) => !skill.inResume);
  if (goal.resume && gaps.length) out.push({ text: `Learn or show proof of ${gaps[0].name}. The job asks for it and your resume doesn't mention it.`, kind: "lesson", track: gaps[0].track });
  if (practice.answers < 3) out.push({ text: "Answer three practice questions from this job.", kind: "practice" });
  else if ((practice.average ?? 0) < 70) out.push({ text: "Redo your lowest-scoring answer using the feedback.", kind: "practice" });
  const open = PREP_CHECKLIST.find((item) => !goal.checklist[item.id]);
  if (open) out.push({ text: open.label, kind: "checklist" });
  if (!goal.applicationId && goal.status !== "Closed") out.push({ text: "Add this job to your Application Tracker so you remember to follow up.", kind: "tracker" });
  if (!out.length) out.push({ text: "Do one full mock interview with questions from this job, out loud.", kind: "practice" });
  return out.slice(0, 4);
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

const str = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

function newId(): string {
  const bytes = new Uint8Array(9);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Reads a stored goal defensively: storage can be edited by hand or come from an older version. */
export function cleanGoal(raw: unknown): JobGoal | null {
  if (!raw || typeof raw !== "object") return null;
  const g = raw as Record<string, unknown>;
  if (typeof g.id !== "string" || !/^[a-z0-9]{6,40}$/.test(g.id)) return null;
  const resume = g.resume && typeof g.resume === "object" ? g.resume as Record<string, unknown> : null;
  const docs = Array.isArray(g.docs) ? g.docs : [];
  const checklist = g.checklist && typeof g.checklist === "object" ? g.checklist as Record<string, unknown> : {};
  const now = new Date().toISOString();
  return {
    id: g.id,
    title: str(g.title, GOAL_LIMITS.title),
    company: str(g.company, GOAL_LIMITS.company),
    jobUrl: str(g.jobUrl, GOAL_LIMITS.url),
    jobText: str(g.jobText, LIMITS.jobChars),
    resume: resume && typeof resume.text === "string" && resume.text.trim() ? { text: resume.text.slice(0, LIMITS.resumeChars), fileName: str(resume.fileName, 120) || undefined, masked: Number(resume.masked) || 0 } : null,
    status: (GOAL_STATUSES as readonly string[]).includes(g.status as string) ? g.status as GoalStatus : "Preparing",
    notes: str(g.notes, GOAL_LIMITS.notes),
    docs: docs.slice(0, GOAL_LIMITS.docs).flatMap((d) => {
      if (!d || typeof d !== "object" || typeof (d as GoalDoc).id !== "string") return [];
      const doc = d as GoalDoc;
      return [{ id: doc.id.slice(0, 40), name: str(doc.name, GOAL_LIMITS.docName) || "Untitled", text: str(doc.text, GOAL_LIMITS.docChars), at: str(doc.at, 40) || now }];
    }),
    checklist: Object.fromEntries(PREP_CHECKLIST.map((item) => [item.id, checklist[item.id] === true])),
    applicationId: str(g.applicationId, 40) || undefined,
    createdAt: str(g.createdAt, 40) || now,
    updatedAt: str(g.updatedAt, 40) || now,
  };
}

export function loadGoals(): JobGoal[] {
  try {
    const raw = JSON.parse(localStorage.getItem(GOALS_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.map(cleanGoal).filter((g): g is JobGoal => g !== null).slice(0, GOAL_LIMITS.goals) : [];
  } catch {
    return [];
  }
}

export function saveGoals(goals: JobGoal[]): boolean {
  try {
    localStorage.setItem(GOALS_KEY, JSON.stringify(goals.slice(0, GOAL_LIMITS.goals)));
    return true;
  } catch {
    return false;
  }
}

export function goalById(id: string | undefined): JobGoal | null {
  if (!id) return null;
  return loadGoals().find((goal) => goal.id === id) ?? null;
}

export function newGoal(input: { title: string; company: string; jobUrl?: string; jobText?: string }): JobGoal {
  const now = new Date().toISOString();
  return {
    id: newId(),
    title: input.title.trim().slice(0, GOAL_LIMITS.title) || "Untitled job",
    company: input.company.trim().slice(0, GOAL_LIMITS.company),
    jobUrl: (input.jobUrl ?? "").trim().slice(0, GOAL_LIMITS.url),
    jobText: (input.jobText ?? "").slice(0, LIMITS.jobChars),
    resume: null,
    status: "Preparing",
    notes: "",
    docs: [],
    checklist: Object.fromEntries(PREP_CHECKLIST.map((item) => [item.id, false])),
    createdAt: now,
    updatedAt: now,
  };
}

/** The resume text as it is saved with a goal: contact details and IDs masked first. */
export function maskedResume(text: string, fileName?: string): JobGoal["resume"] {
  const trimmed = text.slice(0, LIMITS.resumeChars);
  if (!trimmed.trim()) return null;
  const { text: masked, counts } = redact(trimmed, { name: guessName(trimmed) });
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return { text: masked, fileName, masked: total };
}

export const newDocId = newId;

/**
 * Deletes a goal and what belongs only to it: its job post, saved resume, documents, checklist and
 * interview reports. Answers practised for it stay in the general history, without the link.
 */
export function removeGoal(goalId: string): { goals: JobGoal[]; saved: boolean } {
  saveDebriefs(loadDebriefs().filter((d) => d.goalId !== goalId));
  unlinkGoal(goalId);
  const goals = loadGoals().filter((g) => g.id !== goalId);
  return { goals, saved: saveGoals(goals) };
}
