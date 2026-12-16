// A follow-up question, like a real interviewer would ask after an answer. Written by simple rules
// on this device (not AI): it looks at what the answer left out and asks for that one thing.

import type { CoachEvaluation, CoachQuestion } from "../../shared/coach";

const TOOL_WORDS: [RegExp, string][] = [
  [/\bcanva\b/i, "Canva"], [/google sheets|\bsheets\b|spreadsheet/i, "Google Sheets"], [/\bexcel\b/i, "Excel"], [/\btrello\b/i, "Trello"],
  [/\basana\b/i, "Asana"], [/\bnotion\b/i, "Notion"], [/\bshopify\b/i, "Shopify"], [/\bhubspot\b/i, "HubSpot"], [/\bcapcut\b/i, "CapCut"],
  [/\bclickup\b/i, "ClickUp"], [/\bgmail\b/i, "Gmail"], [/google calendar|\bcalendar\b/i, "the calendar"], [/\bcrm\b/i, "the CRM"],
  [/\bwordpress\b/i, "WordPress"], [/\bzendesk\b|\bfreshdesk\b/i, "the helpdesk"],
];

const LOOK_FOR = "A short, specific answer that adds one new true detail. If you don't know, say so and explain how you'd find out.";

/** One follow-up for this answer, or null. A follow-up never gets its own follow-up. */
export function followUpFor(question: CoachQuestion, answer: string, evaluation: CoachEvaluation): CoachQuestion | null {
  if (question.id.startsWith("fu-")) return null;
  const make = (text: string): CoachQuestion => ({
    id: `fu-${question.id}`.slice(0, 120),
    text,
    type: question.type,
    difficulty: question.difficulty,
    role: question.role,
    lookFor: LOOK_FOR,
    source: "bank",
    format: question.format,
  });
  const story = question.type === "behavioral" || question.type === "situational";
  if (question.format === "salary") return make("If we can't meet that number, what would you do?");
  if (question.format === "discovery") return make("Okay. What would you need from me in your first week?");
  if (story && evaluation.star && !evaluation.star.result) return make("And what was the result? How did you know it worked?");
  if (story && evaluation.star && !evaluation.star.action) return make("What exactly did you do yourself, step by step?");
  const tool = TOOL_WORDS.find(([re]) => re.test(answer));
  if (tool && (question.type === "technical" || question.type === "behavioral")) return make(`You mentioned ${tool[1]}. What did you actually make or do with it?`);
  if (!/\d/.test(answer) && (question.type === "behavioral" || question.type === "technical")) return make("Can you give me one specific example, with a date, a number or a name of the task?");
  if (question.type === "intro") return make("What kind of client or company do you most want to work with, and why?");
  if (evaluation.overall >= 80) return make("Good. What would you do differently if you did it again?");
  if (question.type === "hr") return make("Can you tell me a bit more about that?");
  return null;
}
