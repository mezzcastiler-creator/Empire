// Fictional beginner sample for the simulated interview demo.
// It uses a self-initiated practice project, never invented paid-client history.

import type { ExtractResult } from "../../shared/types";
export { DEMO_PROFILE } from "../../shared/demo-profile";

export const DEMO_PERSON = "Alex Rivera";

export interface IllustrativeRaw {
  answer: string;
  keyPoints: string[];
  claims: { text: string; source: string }[];
  missingEvidence: string;
  alternative: string;
  alternativeClaims?: { text: string; source: string }[];
}

export interface DemoQuestion {
  question: string;
  illustrative: IllustrativeRaw;
}

export const DEMO_QUESTIONS: DemoQuestion[] = [
  {
    question: "How would you organise product information before creating a listing?",
    illustrative: {
      answer: "I would check the source sheet first: product name, SKU, variations, price, images and approved features. In my practice project, I organised fictional product details in a structured Google Sheets catalogue and checked SKU names, variations, and missing information. I would draft the listing only from facts the client has confirmed.",
      keyPoints: ["Check the approved source sheet", "Keep SKU and variations accurate", "Flag missing facts instead of guessing"],
      claims: [{ text: "organised fictional product details in a structured Google Sheets catalogue", source: "S4" }, { text: "checked SKU names, variations, image requirements, and missing information", source: "S6" }],
      missingEvidence: "This is a practice-project example, not proof of paid e-commerce client experience.",
      alternative: "I have practised this workflow in a fictional store project. I can show you the sample catalogue and explain the checks I used.",
    },
  },
  {
    question: "What would you do if a product detail was missing from the source sheet?",
    illustrative: {
      answer: "I would not make up the missing detail or copy it from another store. I would mark the field as missing and ask the product owner before publishing. In my practice project, I drafted sample listing copy using only the supplied product facts and checked for missing information first.",
      keyPoints: ["Do not invent product claims", "Record the missing field", "Ask the authorised product owner"],
      claims: [{ text: "drafted sample product listing copy using only the supplied product facts", source: "S5" }, { text: "checked SKU names, variations, image requirements, and missing information", source: "S6" }],
      missingEvidence: "The fictional practice brief demonstrates the approach; it does not claim experience with a live client catalogue.",
      alternative: "I am careful not to guess. I would flag the missing detail and wait for an approved answer before completing the listing.",
    },
  },
  {
    question: "How would you respond to a customer asking about a delayed order?",
    illustrative: {
      answer: "I would check the order status in the client's approved system, acknowledge the customer's concern, and share only what the system confirms. In my practice project, I created a sample order-exception log and a clear handoff note. I would follow the client's escalation rules for anything outside my authority.",
      keyPoints: ["Check the approved order system", "Acknowledge the concern", "Do not promise an unverified delivery date"],
      claims: [{ text: "created a sample order-exception log and a clear handoff note", source: "S7" }],
      missingEvidence: "The sample profile shows a practice order-exception log, not paid customer-support work.",
      alternative: "I have practised documenting order issues. In a real role, I would follow your support policy and escalate anything outside my authority.",
    },
  },
  {
    question: "Which tools have you practised, and what have you used them for?",
    illustrative: {
      answer: "I have practised using Google Sheets to organise a fictional product catalogue and track missing details. I have also used Canva for basic layouts. I would describe my level honestly and learn the tools your team uses through your documented process.",
      keyPoints: ["Google Sheets for product data", "Canva basics", "Honest about beginner skill level"],
      claims: [{ text: "Organised fictional product details in a structured Google Sheets catalogue", source: "S4" }, { text: "Canva basics", source: "S8" }],
      missingEvidence: "The example does not claim advanced or professional certification in either tool.",
      alternative: "I am comfortable with the basics and I am still practising. I can show you the sample file and learn your preferred workflow.",
    },
  },
  {
    question: "Why are you interested in this junior e-commerce virtual assistant role?",
    illustrative: {
      answer: "I am a beginner VA learner, and I have completed self-initiated practice projects, including the Northstar Home Goods product catalogue practice project. I enjoy organising information and checking details, so e-commerce support fits me. I want a role where I can keep learning and contribute reliably.",
      keyPoints: ["Connect interests to the actual work", "Use a relevant practice example", "Show a realistic learning mindset"],
      claims: [{ text: "A beginner VA learner who has completed self-initiated practice projects", source: "S2" }, { text: "Northstar Home Goods product catalogue practice project (fictional)", source: "S9" }],
      missingEvidence: "This is an illustrative answer. A real applicant should replace it with their own genuine reasons and examples.",
      alternative: "I am interested because the role combines organisation, accuracy, and customer support — areas I have been practising and want to develop further.",
    },
  },
];

/** Questions that never change. Each has a natural voice clip (public/voice/). */
export const FIXED_PRACTICE_QUESTIONS = {
  intro: "Can you tell me a little about yourself?",
  whyRole: "Why are you interested in this role?",
  strongest: "What are you strongest at professionally?",
  proud: "Tell me about a project you are proud of.",
  difficult: "Tell me about a time you handled a difficult situation.",
  improve: "What would you like to improve in your first 90 days?",
  questions: "What questions do you have for us?",
} as const;

export function practiceQuestions(p: ExtractResult): string[] {
  const F = FIXED_PRACTICE_QUESTIONS;
  const role = p.job.title && p.job.title !== "Not stated" ? p.job.title : "";
  const company = p.job.company && p.job.company !== "Not stated" ? ` at ${p.job.company}` : "";
  const skill = p.job.requiredSkills[0] ?? p.candidate.skills[0];
  const resp = p.job.responsibilities[0];
  return [
    F.intro,
    role ? `Why are you interested in the ${role} position${company}?` : F.whyRole,
    skill ? `What experience do you have with ${skill}?` : F.strongest,
    resp ? `This role involves this: ${resp.replace(/\.$/, "")}. How would you approach it?` : F.proud,
    F.difficult,
    F.improve,
    F.questions,
  ];
}
