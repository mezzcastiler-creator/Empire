import type { ExtractResult } from "./types";
import { normalizeExtract } from "./validate";

/** Fictional beginner sample. It deliberately contains no claims from a real user's resume. */
export const DEMO_PROFILE: ExtractResult = {
  candidate: {
    headline: "Beginner Virtual Assistant · E-commerce Support",
    summary: "A beginner VA learner who has completed self-initiated practice projects in product data organisation, listing quality checks, and customer-support workflows. No paid-client experience is claimed in this sample.",
    experience: [
      {
        role: "Self-initiated Practice Project",
        organization: "Northstar Home Goods (fictional sample store)",
        period: "2026",
        highlights: [
          "Organised fictional product details in a structured Google Sheets catalogue",
          "Drafted sample product listing copy using only the supplied product facts",
          "Checked SKU names, variations, image requirements, and missing information",
          "Created a sample order-exception log and a clear handoff note",
        ],
      },
    ],
    skills: ["Google Sheets", "Product data organisation", "Listing quality checks", "Canva basics", "Written communication", "Customer support fundamentals", "File organisation"],
    education: [],
    certifications: [],
    projects: ["Northstar Home Goods product catalogue practice project (fictional)"],
    achievements: [],
  },
  job: {
    company: "BrightCart Studio (fictional)",
    title: "Junior E-commerce Virtual Assistant",
    location: "Remote",
    responsibilities: ["Organise product information", "Prepare draft product listings", "Check SKU and variation details", "Record order issues and prepare customer-support handoffs"],
    qualifications: ["Careful with details", "Comfortable learning online tools", "Clear written communication", "Willingness to follow documented workflows"],
    requiredSkills: ["Google Sheets", "Product listing QA", "Written communication"],
    niceToHave: ["Shopify", "Canva", "Customer support tools"],
  },
  sourceNotes: [],
};

/** Only this exact built-in fictional profile may use the Gemini free tier. */
export function isDemoProfile(profile: ExtractResult): boolean {
  return JSON.stringify(normalizeExtract(profile)) === JSON.stringify(normalizeExtract(DEMO_PROFILE));
}

/** Exact safe prompts for the fictional beginner demo only. */
export const DEMO_FREE_QUESTIONS = [
  "How would you organise product information before creating a listing?",
  "What would you do if a product detail was missing from the source sheet?",
  "How would you respond to a customer asking about a delayed order?",
  "Which tools have you practised, and what have you used them for?",
  "Why are you interested in this junior e-commerce virtual assistant role?",
  "Can you tell me about yourself?",
  "Why should we consider you as a beginner?",
  "How do you check your work before handing it over?",
] as const;

function normaliseDemoQuestion(value: string): string {
  return value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export function isSafeDemoQuestion(value: string): boolean {
  const q = normaliseDemoQuestion(value);
  return DEMO_FREE_QUESTIONS.some((sample) => normaliseDemoQuestion(sample) === q);
}
