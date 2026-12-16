// Interview formats for the practice coach. Each format is a kind of real conversation a VA meets
// (an HR screen, a recruiter call, a client discovery call…). Every question still carries one of
// the five stored question types, so saved scores stay compatible with the account table.

import type { CoachQuestion, Difficulty, QuestionType } from "../../shared/coach";
import { bankQuestions } from "./bank";

export type FormatId = "mixed" | "intro" | "hr" | "recruiter" | "behavioral" | "situational" | "technical" | "discovery" | "salary";

export const FORMATS: { id: FormatId; label: string; help: string }[] = [
  { id: "mixed", label: "Mixed interview", help: "One question of each kind, like a real first interview." },
  { id: "intro", label: "Tell me about yourself", help: "Present, past, future. About one minute." },
  { id: "hr", label: "HR screening", help: "Why this job, your hours, strengths and weaknesses." },
  { id: "recruiter", label: "Recruiter call", help: "A short screen from an agency: availability, set-up, experience and rate." },
  { id: "behavioral", label: "Behavioral", help: "\"Tell me about a time…\" Use STAR (see Learn)." },
  { id: "situational", label: "Situational", help: "\"What would you do if…\" Give clear steps." },
  { id: "technical", label: "Skills and tools", help: "How you'd do the real work, and which tools." },
  { id: "discovery", label: "Client discovery call", help: "A business owner checks if you can take work off their plate." },
  { id: "salary", label: "Rate and salary talk", help: "Say your rate calmly and handle a lower offer." },
];

export const FORMAT_LABEL = Object.fromEntries(FORMATS.map((f) => [f.id, f.label])) as Record<FormatId, string>;

type Item = [text: string, lookFor: string];
type Bank = Record<Difficulty, Item[]>;

const EXTRA: Record<"recruiter" | "discovery" | "salary", { type: QuestionType; bank: Bank }> = {
  recruiter: {
    type: "hr",
    bank: {
      beginner: [
        ["Are you available to work full time, and which hours can you cover?", "Exact hours in the client's time zone, and only hours you can really keep."],
        ["What do you have for work: computer, internet and a backup?", "Your real set-up, your internet speed if you know it, and your plan if the power or internet goes out."],
        ["Briefly, what VA work have you done so far?", "A short, true summary. Practice projects are fine if you call them practice."],
      ],
      intermediate: [
        ["Why are you looking for a new client right now?", "A positive, honest reason. No complaints about a past client."],
        ["Which tools have you used every day in your past work or practice?", "Three or four tools with one thing you did in each."],
        ["How soon could you start if we move you forward?", "A real date, and any notice you owe someone else."],
      ],
      advanced: [
        ["We have three clients hiring. Which kind of work suits you best, and why?", "A clear choice tied to your skills and proof, not 'anything'."],
        ["What would a past client or teacher say you need to work on?", "A real, minor weakness and what you're doing about it."],
        ["Walk me through how you'd hand over your work if you got sick for two days.", "A short SOP, shared logins through a password manager, and a clear status note."],
      ],
    },
  },
  discovery: {
    type: "situational",
    bank: {
      beginner: [
        ["I'm a busy business owner. Which tasks could you take off my plate first?", "Ask what eats their time, then name two or three simple tasks you can start with."],
        ["How would you get started in your first week with me?", "Access, a short call, a task list, a first small win and a daily update."],
        ["What do you need from me before you can start?", "Logins shared safely, priorities, examples of good work and how they like updates."],
      ],
      intermediate: [
        ["My inbox and calendar are a mess. How would you fix that?", "Labels or folders, a daily routine, rules for what you can answer, and a check-in."],
        ["How will I know you're actually working when I can't see you?", "Daily end-of-day reports, a shared task board and clear deadlines."],
        ["What questions do you have for me about my business?", "Two or three real questions about their goals, customers and busiest tasks."],
      ],
      advanced: [
        ["I've hired two VAs before and it didn't work out. Why would you be different?", "Ask what went wrong, then explain how your process prevents it. No promises you can't keep."],
        ["If I give you ten hours a week, what would you focus on to make the biggest difference?", "Ask about goals first, then pick the tasks that save them the most time or money."],
        ["How would you document what you do, so it doesn't all live in your head?", "SOPs in a shared folder, short screen recordings, and a weekly summary."],
      ],
    },
  },
  salary: {
    type: "hr",
    bank: {
      beginner: [
        ["What is your expected hourly rate?", "One clear number or a narrow range, said calmly, based on research for your skill level."],
        ["Are you okay starting with a short paid trial?", "Yes to a short paid trial with clear tasks; careful with long unpaid 'tests'."],
        ["How do you prefer to be paid?", "Your real preferred method and schedule, said simply."],
      ],
      intermediate: [
        ["Your rate is higher than our budget. Can you go lower?", "Stay polite, explain the value, and offer options: fewer hours or a smaller scope, not just a lower rate."],
        ["Why should we pay you more than other beginners?", "Your proof: portfolio samples, tools you know, how reliable your process is."],
        ["Would you accept a fixed monthly fee instead of hourly?", "Ask about the hours and tasks first, then work out whether the fee is fair."],
      ],
      advanced: [
        ["We can offer half your rate now and review it in three months. What do you say?", "Ask what the review depends on, get it in writing, or propose a middle number."],
        ["How do you decide when to raise your rate with a client?", "New skills, more responsibility, time with the client, and how you raise it politely."],
        ["What would make you turn down this job?", "Honest deal-breakers (unpaid work, unsafe payment methods, hours you can't keep), said professionally."],
      ],
    },
  },
};

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}

/** The questions for one format, role and level. Mixed is one of each kind, in a natural order. */
export function formatQuestions(format: FormatId, role: string, difficulty: Difficulty): CoachQuestion[] {
  if (format === "recruiter" || format === "discovery" || format === "salary") {
    const { type, bank } = EXTRA[format];
    return bank[difficulty].map(([text, lookFor]) => ({ id: `fmt-${format}-${difficulty}-${slug(text)}`, text, lookFor, type, difficulty, role, source: "bank" as const, format }));
  }
  return bankQuestions(role, format, difficulty).map((q) => ({ ...q, format }));
}

/** Every extra format question, for tests. */
export function allFormatQuestions(): CoachQuestion[] {
  const levels: Difficulty[] = ["beginner", "intermediate", "advanced"];
  return (["recruiter", "discovery", "salary"] as const).flatMap((f) => levels.flatMap((d) => formatQuestions(f, "General Virtual Assistant", d)));
}

const LEVELS: Difficulty[] = ["beginner", "intermediate", "advanced"];

/**
 * Adaptive difficulty: a strong answer (80+) moves the next question up a level, a weak one
 * (under 50) moves it down. Anything in between keeps the level.
 */
export function nextLevel(current: Difficulty, overall: number): Difficulty {
  const i = LEVELS.indexOf(current);
  if (overall >= 80 && i < LEVELS.length - 1) return LEVELS[i + 1];
  if (overall < 50 && i > 0) return LEVELS[i - 1];
  return current;
}
