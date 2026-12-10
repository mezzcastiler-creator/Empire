// JSON Schemas sent to Gemini (responseJsonSchema) so the model returns predictable JSON.
// Only the subset of JSON Schema that Gemini supports is used.

import type { Stage } from "./types";

const str = (description?: string) => ({ type: "string", ...(description ? { description } : {}) });
const strList = (description?: string, maxItems = 12) => ({
  type: "array",
  items: { type: "string" },
  maxItems,
  ...(description ? { description } : {}),
});

const extractSchema = {
  type: "object",
  properties: {
    candidate: {
      type: "object",
      properties: {
        headline: str("A short professional headline based only on the resume, e.g. 'Community Manager, Web3'."),
        summary: str("2–3 sentence factual summary of the candidate's background."),
        experience: {
          type: "array",
          maxItems: 12,
          items: {
            type: "object",
            properties: {
              role: str(),
              organization: str(),
              period: str("Dates exactly as written, or empty string."),
              highlights: strList("Responsibilities and achievements as written in the resume.", 8),
            },
            required: ["role", "organization", "period", "highlights"],
          },
        },
        skills: strList(undefined, 30),
        education: strList(),
        certifications: strList(),
        projects: strList(),
        achievements: strList(),
      },
      required: ["headline", "summary", "experience", "skills", "education", "certifications", "projects", "achievements"],
    },
    job: {
      type: "object",
      properties: {
        company: str("Company name, or 'Not stated'."),
        title: str("Job title, or 'Not stated'."),
        location: str("Location / remote status, or empty string."),
        responsibilities: strList(undefined, 15),
        qualifications: strList(undefined, 15),
        requiredSkills: strList(undefined, 20),
        niceToHave: strList(undefined, 12),
      },
      required: ["company", "title", "location", "responsibilities", "qualifications", "requiredSkills", "niceToHave"],
    },
    sourceNotes: strList("Short notes about missing or unclear information in the materials.", 6),
  },
  required: ["candidate", "job", "sourceNotes"],
};

const analysisSchema = {
  type: "object",
  properties: {
    profileSummary: str("3–4 sentences describing the candidate as a recruiter would."),
    strengths: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        properties: { title: str(), evidence: str("Specific evidence from the materials.") },
        required: ["title", "evidence"],
      },
    },
    transferableSkills: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        properties: { skill: str(), howItApplies: str() },
        required: ["skill", "howItApplies"],
      },
    },
    alignment: {
      type: "object",
      properties: {
        fitLevel: { type: "string", enum: ["strong", "good", "partial", "stretch"] },
        verdict: str("2 sentences, honest."),
        matches: {
          type: "array",
          maxItems: 8,
          items: {
            type: "object",
            properties: { requirement: str(), evidence: str() },
            required: ["requirement", "evidence"],
          },
        },
      },
      required: ["fitLevel", "verdict", "matches"],
    },
    gaps: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        properties: {
          gap: str(),
          severity: { type: "string", enum: ["low", "medium", "high"] },
          howToAddress: str("Truthful way to address it in the interview."),
        },
        required: ["gap", "severity", "howToAddress"],
      },
    },
    recruiterView: {
      type: "object",
      properties: {
        firstImpression: str(),
        concerns: strList(undefined, 5),
        whatWouldImpress: strList(undefined, 5),
      },
      required: ["firstImpression", "concerns", "whatWouldImpress"],
    },
    preparationPlan: {
      type: "array",
      maxItems: 6,
      items: {
        type: "object",
        properties: { action: str(), why: str() },
        required: ["action", "why"],
      },
    },
  },
  required: ["profileSummary", "strengths", "transferableSkills", "alignment", "gaps", "recruiterView", "preparationPlan"],
};

const questionSchema = (maxItems: number) => ({
  type: "object",
  properties: {
    questions: {
      type: "array",
      maxItems,
      items: {
        type: "object",
        properties: {
          category: str(),
          question: str(),
          whyAsked: str("One sentence: what the interviewer is really checking."),
          answer: str("Natural, spoken first-person answer, 90–170 words."),
          star: {
            anyOf: [
              {
                type: "object",
                properties: { situation: str(), task: str(), action: str(), result: str() },
                required: ["situation", "task", "action", "result"],
              },
              { type: "null" },
            ],
          },
          keyPoints: strList(undefined, 4),
          followUps: strList(undefined, 3),
          needsPersonalDetail: str("What the candidate should add from memory, or empty string."),
        },
        required: ["category", "question", "whyAsked", "answer", "star", "keyPoints", "followUps", "needsPersonalDetail"],
      },
    },
  },
  required: ["questions"],
});

export const STAGE_SCHEMAS: Record<Stage, unknown> = {
  extract: extractSchema,
  analysis: analysisSchema,
  behavioral: questionSchema(5),
  role: questionSchema(6),
};

/** Schema for a live copilot suggestion. Support is computed by the server, not the model. */
export const COPILOT_SCHEMA = {
  type: "object",
  properties: {
    question: str("The interviewer's question, cleaned up from the transcript."),
    answer: str("First-person spoken answer, 50–90 words (about 20–40 seconds spoken)."),
    keyPoints: strList("2–3 very short glanceable cues (max 6 words each).", 3),
    claims: {
      type: "array",
      maxItems: 6,
      description: "Every factual statement in the answer about the candidate, each citing ONE source line id (e.g. S3) that supports it, or empty string if no line supports it.",
      items: {
        type: "object",
        properties: { text: str("The factual statement as phrased in the answer."), source: str("Source id like S3, or empty string.") },
        required: ["text", "source"],
      },
    },
    missingEvidence: str("What the profile does not show that the question asks about, or empty string."),
    alternative: str("If the candidate lacks direct experience, an honest 40–70 word answer using ONLY cited facts. Otherwise empty string."),
    alternativeClaims: {
      type: "array",
      maxItems: 6,
      description: "Every factual statement in alternative, each citing ONE source line id or empty string if unsupported.",
      items: {
        type: "object",
        properties: { text: str("The factual statement as phrased in the alternative."), source: str("Source id like S3, or empty string.") },
        required: ["text", "source"],
      },
    },
  },
  required: ["question", "answer", "keyPoints", "claims", "missingEvidence", "alternative", "alternativeClaims"],
};
