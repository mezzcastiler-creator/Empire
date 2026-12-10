// Interview questions built from the person's own resume: their roles, the results they list, their
// projects, training, studies and skills, and the job they're applying for. Made on the device in a few
// milliseconds, so the free plan gets personal questions without sending a resume anywhere.
//
// Each question names the resume lines it's about ("focus"), so the answer can use exactly those lines.
// A seed varies the selection, so practising again gives a different set.

import type { ExperienceItem, ExtractResult } from "../../shared/types";
import { profileSources } from "../../shared/copilot";
import { IRREGULAR_PAST, startsWithVerb } from "./resumeParser";

export { startsWithVerb };

export type FocusKind =
  | "intro"
  | "duties"
  | "highlight"
  | "challenge"
  | "career"
  | "project"
  | "certification"
  | "education"
  | "achievement"
  | "skill"
  | "motivation"
  | "gap"
  | "general";

export interface ResumeQuestion {
  question: string;
  kind: FocusKind;
  /** The profile source lines this question is about (same text as profileSources). */
  focus: string[];
  /** Why interviewers ask it, in one sentence. */
  why: string;
  behavioural: boolean;
}

const PLACEHOLDER = /^(please (write|add)|not stated)/i;
const PRACTICE = /\b(practice|practise|fictional|sample|self-initiated|personal project|course|training|bootcamp|capstone|mock|volunteer|school|exercise)\b/i;
const RESULT = /\d|%|\b(increased|reduced|grew|improved|saved|won|top|award|recogni[sz]ed|promoted|exceeded|achieved|launched|built|led|trained|cut)\b/i;

const WHY: Record<FocusKind, string> = {
  intro: "They want a short, clear story of who you are and why you fit, in under a minute.",
  duties: "They want to know what you actually did day to day, in your own words.",
  highlight: "They want proof behind a line on your resume: what you did and how it turned out.",
  challenge: "They want to see how you stay calm and solve problems when things go wrong.",
  career: "They want to understand your choices and how your past work connects to this role.",
  project: "They want to know your part in the project and what you learned from it.",
  certification: "They want to know whether you can use what the training taught you.",
  education: "They want to know how your studies prepared you for real work.",
  achievement: "They want to hear what you did to earn it, and whether you can do it again.",
  skill: "They want a real example, not just a skill name on a list.",
  motivation: "They want to know you chose this role on purpose, not at random.",
  gap: "They want to see that you're honest about what you don't know yet, and how fast you learn.",
  general: "They want to see how you think and work.",
};

const BEHAVIOURAL = new Set<FocusKind>(["highlight", "challenge", "career", "achievement"]);

/** Small seeded random generator, so a seed always gives the same set (useful for tests). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const short = (text: string, max = 90) => {
  const t = text.replace(/\s+/g, " ").replace(/[.;:]+$/, "").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[,;:\s]+$/, "")}…`;
};
const lowerFirst = (t: string) => (t && !/^[A-Z]{2,}|^[A-Z][a-z]*[A-Z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const article = (word: string) => (/^[aeiou]/i.test(word) && !/^(user|uni|euro)/i.test(word) ? "an" : "a");
const where = (e: ExperienceItem) => [e.role, e.organization].filter(Boolean).join(" at ");
const atOrg = (e: ExperienceItem) => (e.organization && !/^self[- ]employed$/i.test(e.organization) ? ` at ${e.organization}` : "");
const isCurrent = (e: ExperienceItem) => /present|current|now|to date|ongoing/i.test(e.period);
const usable = (t: string) => Boolean(t) && !PLACEHOLDER.test(t);
const isPractice = (e: ExperienceItem) => PRACTICE.test(`${e.role} ${e.organization}`);
/** "for Northstar Home Goods" from "Northstar Home Goods (fictional sample store)". */
/** Drops bracketed notes such as "(fictional)" or "(2024)" that read oddly when spoken in a question. */
export const plain = (text: string) => text.replace(/\s*\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

/** "Shopify Store Management Course, 2024" → "the Shopify Store Management Course"; trailing years, dates and providers in brackets go. */
export function courseName(line: string): string {
  const name = line.replace(/\s*\([^)]*\)\s*$/, "").replace(/[\s,–—-]*(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*$/i, "").trim();
  return /^(course|training|seminar|workshop|bootcamp|program|programme|certificate|certification)\b/i.test(name.split(/\s+/).slice(-1)[0] ?? "") && !/^(the|a|an)\s/i.test(name) ? `the ${name}` : name;
}

const forOrg = (e: ExperienceItem) => {
  const org = e.organization.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  return org && !/^self[- ]employed$/i.test(org) ? ` for ${org}` : "";
};



/** "Handled 60+ calls" → "you handled 60+ calls"; null when the line doesn't start with a verb. */
function youDid(highlight: string): string | null {
  return startsWithVerb(highlight) ? `you ${lowerFirst(short(highlight, 100))}` : null;
}

/** Finds the source line for an experience entry's header or one of its highlights. */
function sourceFor(sources: string[], prefix: string, contains?: string): string | undefined {
  return sources.find((s) => (contains ? s.startsWith(`${prefix}: `) && s.includes(contains.slice(0, 40)) : s === prefix || s.startsWith(`${prefix} (`)));
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** When a role ended, as a sortable number: "Present" is newest; no date keeps the resume's order. */
function endKey(period: string): number {
  if (!period) return -1;
  if (/present|current|now|to date|ongoing/i.test(period)) return 99999;
  const end = period.split(/\s+(?:–|-|to|until)\s+/i).pop() ?? period;
  const year = Math.max(...[...end.matchAll(/(?:19|20)\d{2}/g)].map((m) => Number(m[0])), 0);
  const month = MONTHS.findIndex((m) => end.toLowerCase().includes(m));
  return year ? year * 12 + Math.max(month, 0) : -1;
}

/** Roles newest first, whatever order the resume lists them in. */
export function newestFirst(items: ExperienceItem[]): ExperienceItem[] {
  if (items.every((e) => endKey(e.period) < 0)) return items;
  return items.map((e, i) => ({ e, i, k: endKey(e.period) })).sort((a, b) => b.k - a.k || a.i - b.i).map((x) => x.e);
}

/** How strongly a resume line shows a result: a percentage beats a count, which beats a result verb. */
function resultScore(line: string): number {
  return (/%/.test(line) ? 3 : 0) + (/\d+\+|\b\d{2,}\b/.test(line) ? 2 : 0) + (/\b(increased|reduced|grew|improved|saved|won|top|award|recogni[sz]ed|promoted|exceeded|achieved|launched|built|led|trained|cut)\b/i.test(line) ? 2 : 0) + (/\d/.test(line) ? 1 : 0);
}

const pastTense = (line: string) => {
  const w = (line.trim().split(/\s+/)[0] ?? "").replace(/[^A-Za-z]/g, "");
  return /ed$/i.test(w) || IRREGULAR_PAST.test(w);
};

export interface QuestionOptions {
  count?: number;
  seed?: number;
}

/** The candidate pool: every question the resume supports, grouped by kind. */
export function questionPool(profile: ExtractResult): ResumeQuestion[] {
  const c = profile.candidate;
  const j = profile.job;
  const sources = profileSources(profile).map((s) => s.text);
  const exp = newestFirst(c.experience.filter((e) => usable(e.role) || usable(e.organization)));
  const pool: ResumeQuestion[] = [];
  const add = (kind: FocusKind, question: string, focus: (string | undefined)[]) =>
    pool.push({ question, kind, focus: focus.filter((f): f is string => Boolean(f)), why: WHY[kind], behavioural: BEHAVIOURAL.has(kind) });

  // Introduction, shaped by what the resume has.
  const latest = exp[0];
  const earliest = exp[exp.length - 1];
  const edu = c.education.find(usable);
  const headline = usable(c.headline) ? c.headline : "";
  if (latest && isPractice(latest) && exp.every(isPractice)) {
    add("intro", "Tell me about yourself and the practice work you've done so far.", [sourceFor(sources, where(latest))]);
  } else if (exp.length >= 2 && latest.role && earliest.role && latest.role.toLowerCase() !== earliest.role.toLowerCase()) {
    add("intro", `Can you walk me through your background, from ${earliest.role} to your work as ${article(latest.role)} ${latest.role}?`, [sourceFor(sources, where(latest)), sourceFor(sources, where(earliest))]);
  } else if (latest?.role) {
    add("intro", `Tell me about yourself and your work as ${article(latest.role)} ${latest.role}.`, [sourceFor(sources, where(latest))]);
  } else if (edu) {
    add("intro", `Tell me about yourself, starting with your studies in ${short(edu.split(/,|\(/)[0], 60)}.`, [`Education: ${edu}`]);
  } else if (headline) {
    add("intro", `Tell me about yourself and how you got into ${lowerFirst(short(headline.split(/\s*[|·•]\s*/)[0], 60))}.`, [`Headline: ${headline}`]);
  } else {
    add("intro", "Tell me about yourself and the kind of work you want to do.", []);
  }

  // Each of the three most recent roles: duties, the strongest line, a challenge.
  exp.slice(0, 3).forEach((e) => {
    const head = sourceFor(sources, where(e));
    if (isPractice(e)) {
      add("duties", `Walk me through your practice project${forOrg(e)}. What did you do, step by step?`, [head]);
    } else if (e.role) {
      add("duties", isCurrent(e) ? `What are your main responsibilities as ${e.role}${atOrg(e)}?` : `What were your main responsibilities as ${e.role}${atOrg(e)}?`, [head]);
      add("duties", `What did a typical day look like in your role as ${e.role}${atOrg(e)}?`, [head]);
    }
    const ranked = [...e.highlights].sort((a, b) => resultScore(b) - resultScore(a));
    ranked.slice(0, 2).forEach((h) => {
      const line = sourceFor(sources, where(e), h);
      const you = youDid(h);
      const how = pastTense(h) ? "how you did that" : "how you do that";
      add("highlight", you ? `I see ${you}. Walk me through ${how}.` : `Your resume mentions "${short(h)}". What was your part, and how did it turn out?`, [line, head]);
    });
    if (isPractice(e)) add("challenge", `What was the hardest part of your practice project${forOrg(e)}, and how did you handle it?`, [head, sourceFor(sources, where(e), e.highlights[0])]);
    else if (e.organization || e.role) add("challenge", `Tell me about a challenge you faced${atOrg(e) || ` as ${e.role}`} and how you handled it.`, [head, sourceFor(sources, where(e), e.highlights[0])]);
  });

  // A change of direction between two roles.
  for (let i = 0; i < exp.length - 1 && i < 2; i++) {
    const newer = exp[i];
    const older = exp[i + 1];
    if (newer.role && older.role && newer.role.toLowerCase() !== older.role.toLowerCase() && !isPractice(newer) && !isPractice(older)) {
      add("career", `What made you move from ${older.role} to ${newer.role}?`, [sourceFor(sources, where(older)), sourceFor(sources, where(newer))]);
    }
  }

  c.projects.filter(usable).slice(0, 3).forEach((p) => {
    const line = sources.find((s) => s.startsWith("Project: ") && s.includes(p.slice(0, 40)));
    const name = plain(p);
    add("project", `Tell me about this project on your resume: ${short(name, 80)}. What was your part?`, [line]);
    add("project", /\bproject$/i.test(name) ? `What did you learn from the ${short(name, 70)}?` : `What did you learn from your project, ${short(name, 70)}?`, [line]);
  });
  c.certifications.filter(usable).slice(0, 3).forEach((x) => {
    add("certification", `You completed ${short(courseName(x), 80)}. How have you used what you learned?`, [sources.find((s) => s.startsWith("Certification/training: ") && s.includes(x.slice(0, 40)))]);
  });
  c.education.filter(usable).slice(0, 2).forEach((x) => {
    const degree = short(x.split(/,|\(/)[0], 70);
    add("education", `How has your ${degree} helped you prepare for this kind of work?`, [sources.find((s) => s.startsWith("Education: ") && s.includes(x.slice(0, 40)))]);
  });
  c.achievements.filter(usable).slice(0, 2).forEach((a) => {
    add("achievement", `Your resume lists "${short(a, 80)}". What did you do to earn that?`, [sources.find((s) => s.startsWith("Achievement: ") && s.includes(a.slice(0, 40)))]);
  });

  // Skills: the ones the job asks for first.
  const skills = c.skills.filter(usable);
  const lowerSkills = skills.map((s) => s.toLowerCase());
  const resumeText = JSON.stringify(c).toLowerCase();
  const wanted = j.requiredSkills.filter((r) => lowerSkills.some((s) => s.includes(r.toLowerCase()) || r.toLowerCase().includes(s)));
  const skillLine = (skill: string) => sources.find((s) => s.startsWith("Skills: ") && s.toLowerCase().includes(skill.toLowerCase()));
  [...new Set([...wanted, ...skills.slice(0, 6)])].slice(0, 5).forEach((skill) => {
    const job = wanted.includes(skill);
    add("skill", job ? `This role needs ${skill}, and it's on your resume. Can you give me an example of how you've used it?` : `Your resume lists ${skill}. Tell me about a task where you used it.`, [skillLine(skill)]);
  });

  // The job they're applying for.
  const title = usable(j.title) ? j.title : "";
  const company = usable(j.company) && plain(j.company) ? ` at ${plain(j.company)}` : "";
  if (title) add("motivation", `Why are you interested in the ${title} role${company}?`, []);
  j.requiredSkills
    .filter((r) => !resumeText.includes(r.toLowerCase()))
    .slice(0, 2)
    .forEach((r) => add("gap", `This role needs ${r}, which isn't on your resume. How would you get up to speed?`, []));

  // Dedupe identical questions.
  const seen = new Set<string>();
  return pool.filter((q) => (seen.has(q.question) ? false : (seen.add(q.question), true)));
}

const GENERAL: ResumeQuestion[] = [
  "Tell me about a time you had to learn something new quickly.",
  "How do you make sure your work is accurate before you hand it over?",
  "How do you handle several tasks with different deadlines?",
  "What would you do if a client's instructions were unclear?",
].map((question) => ({ question, kind: "general" as const, focus: [], why: WHY.general, behavioural: /a time/.test(question) }));

/** Slots in interview order. Each slot takes one question from the first kind that still has one. */
const SLOTS: FocusKind[][] = [
  ["intro"],
  ["duties"],
  ["highlight", "achievement"],
  ["project", "achievement", "certification"],
  ["skill", "certification"],
  ["career", "challenge", "education"],
  ["motivation", "gap", "education", "certification"],
  ["challenge", "highlight", "project", "skill", "gap"],
  ["duties", "skill", "education", "achievement"],
  ["highlight", "project", "certification", "career"],
];

/**
 * Picks a varied, interview-shaped set from the pool: introduction first, then the person's work,
 * results, projects, skills and the job. A different seed gives a different set.
 */
export function resumeQuestions(profile: ExtractResult, opts: QuestionOptions = {}): ResumeQuestion[] {
  const count = Math.max(3, Math.min(opts.count ?? 8, 10));
  const rand = seeded(opts.seed ?? 1);
  const pool = questionPool(profile);
  const left = [...pool];
  const picked: ResumeQuestion[] = [];
  const usedFocus = new Set<string>();
  const take = (q: ResumeQuestion) => {
    picked.push(q);
    left.splice(left.indexOf(q), 1);
    // The intro names the roles only in passing, so it doesn't use up the newest role's story.
    if (q.focus[0] && q.kind !== "intro") usedFocus.add(q.focus[0]);
  };
  for (const slot of SLOTS) {
    if (picked.length >= count) break;
    for (const kind of slot) {
      let options = left.filter((q) => q.kind === kind && !(q.focus[0] && usedFocus.has(q.focus[0]) && q.kind !== "intro"));
      // Interviewers start with the current job: the first duties question is about the newest role (the pool lists it first).
      if (kind === "duties" && options.length && !picked.some((q) => q.kind === "duties")) options = options.filter((q) => q.focus[0] === options[0].focus[0]);
      if (options.length) {
        take(options[Math.floor(rand() * options.length)]);
        break;
      }
    }
  }
  // Fill any remaining places from what is left, then with general questions.
  while (picked.length < count && left.length) {
    const fresh = left.filter((q) => !(q.focus[0] && usedFocus.has(q.focus[0])));
    const from = fresh.length ? fresh : left;
    take(from[Math.floor(rand() * from.length)]);
  }
  for (const g of GENERAL) {
    if (picked.length >= count) break;
    picked.push(g);
  }
  return picked;
}

/** A short count of what the questions are built from, for the profile card. */
export function resumeCoverage(profile: ExtractResult) {
  const c = profile.candidate;
  return {
    roles: c.experience.filter((e) => usable(e.role) || usable(e.organization)).length,
    results: c.experience.reduce((n, e) => n + e.highlights.filter((h) => RESULT.test(h)).length, 0) + c.achievements.filter(usable).length,
    projects: c.projects.filter(usable).length,
    training: c.certifications.filter(usable).length,
    education: c.education.filter(usable).length,
    skills: c.skills.filter(usable).length,
    practiceOnly: c.experience.length > 0 && c.experience.every((e) => PRACTICE.test(`${e.role} ${e.organization}`)),
  };
}
