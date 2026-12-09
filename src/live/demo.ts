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
      answer: "I would start by checking the source sheet and confirming the product name, SKU, variations, price, images, and approved features. I would organise the information in a clear table, mark anything missing, and draft the listing only from facts the client has confirmed.",
      keyPoints: ["Check the approved source sheet", "Keep SKU and variations accurate", "Flag missing facts instead of guessing"],
      claims: [{ text: "organised fictional product details in a structured Google Sheets catalogue", source: "S4" }, { text: "checked SKU names, variations, image requirements, and missing information", source: "S6" }],
      missingEvidence: "This is a practice-project example, not proof of paid e-commerce client experience.",
      alternative: "I have practised this workflow in a fictional store project. I can show you the sample catalogue and explain the checks I used.",
    },
  },
  {
    question: "What would you do if a product detail was missing from the source sheet?",
    illustrative: {
      answer: "I would not make up the missing detail or copy it from another store. I would leave that field marked as missing, note exactly what needs confirmation, and ask the product owner before the listing is published.",
      keyPoints: ["Do not invent product claims", "Record the missing field", "Ask the authorised product owner"],
      claims: [{ text: "drafted sample product listing copy using only the supplied product facts", source: "S5" }, { text: "checked SKU names, variations, image requirements, and missing information", source: "S6" }],
      missingEvidence: "The fictional practice brief demonstrates the approach; it does not claim experience with a live client catalogue.",
      alternative: "I am careful not to guess. I would flag the missing detail and wait for an approved answer before completing the listing.",
    },
  },
  {
    question: "How would you respond to a customer asking about a delayed order?",
    illustrative: {
      answer: "First, I would check the order status in the client's approved system and confirm the latest verified update. I would acknowledge the customer's concern, explain only what the system confirms, and follow the client's escalation rules if the order needs further investigation.",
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
      answer: "I enjoy organising information and making sure details are correct. I chose e-commerce support as a starting specialisation because I like structured tasks such as product data checks and clear handoffs. I am looking for a role where I can keep learning and contribute reliably.",
      keyPoints: ["Connect interests to the actual work", "Use a relevant practice example", "Show a realistic learning mindset"],
      claims: [{ text: "A beginner VA learner who has completed self-initiated practice projects", source: "S1" }, { text: "Northstar Home Goods product catalogue practice project (fictional)", source: "S9" }],
      missingEvidence: "This is an illustrative answer. A real applicant should replace it with their own genuine reasons and examples.",
      alternative: "I am interested because the role combines organisation, accuracy, and customer support — areas I have been practising and want to develop further.",
    },
  },
];

export function practiceQuestions(p: ExtractResult): string[] {
  const role = p.job.title && p.job.title !== "Not stated" ? p.job.title : "this role";
  const company = p.job.company && p.job.company !== "Not stated" ? ` at ${p.job.company}` : "";
  const skill = p.job.requiredSkills[0] ?? p.candidate.skills[0];
  const resp = p.job.responsibilities[0];
  return [
    "Can you tell me a little about yourself?",
    `Why are you interested in the ${role} position${company}?`,
    skill ? `What experience do you have with ${skill}?` : "What are you strongest at professionally?",
    resp ? `This role involves this: ${resp.replace(/\.$/, "")}. How would you approach it?` : "Tell me about a project you are proud of.",
    "Tell me about a time you handled a difficult situation.",
    "What would you like to improve in your first 90 days?",
    "What questions do you have for us?",
  ];
}
