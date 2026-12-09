// Defensive normalisers: whatever the model returns, the UI receives complete, typed objects.
// Missing fields become empty values; nothing is invented.

import type {
  AnalysisResult,
  ExtractResult,
  FitLevel,
  InterviewQuestion,
  QuestionSet,
  StarAnswer,
} from "./types";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const s = (v: unknown, max = 4000): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown, max = 30): string[] => arr(v).map((x) => s(x, 600)).filter(Boolean).slice(0, max);
const o = (v: unknown): Obj => (isObj(v) ? v : {});

/** Parse model text into JSON, tolerating code fences or leading prose. */
export function parseModelJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("The AI response was not valid JSON.");
  }
}

export function normalizeExtract(raw: unknown): ExtractResult {
  const r = o(raw);
  const c = o(r.candidate);
  const j = o(r.job);
  return {
    candidate: {
      headline: s(c.headline, 200),
      summary: s(c.summary, 1200),
      experience: arr(c.experience)
        .map((e) => {
          const x = o(e);
          return {
            role: s(x.role, 200),
            organization: s(x.organization, 200),
            period: s(x.period, 120),
            highlights: strs(x.highlights, 10),
          };
        })
        .filter((e) => e.role || e.organization)
        .slice(0, 15),
      skills: strs(c.skills, 40),
      education: strs(c.education),
      certifications: strs(c.certifications),
      projects: strs(c.projects),
      achievements: strs(c.achievements),
    },
    job: {
      company: s(j.company, 200) || "Not stated",
      title: s(j.title, 200) || "Not stated",
      location: s(j.location, 200),
      responsibilities: strs(j.responsibilities),
      qualifications: strs(j.qualifications),
      requiredSkills: strs(j.requiredSkills),
      niceToHave: strs(j.niceToHave),
    },
    sourceNotes: strs(r.sourceNotes, 8),
  };
}

const FIT: FitLevel[] = ["strong", "good", "partial", "stretch"];
const SEV = ["low", "medium", "high"] as const;

export function normalizeAnalysis(raw: unknown): AnalysisResult {
  const r = o(raw);
  const a = o(r.alignment);
  const rv = o(r.recruiterView);
  const fit = s(a.fitLevel) as FitLevel;
  return {
    profileSummary: s(r.profileSummary),
    strengths: arr(r.strengths)
      .map((x) => ({ title: s(o(x).title, 200), evidence: s(o(x).evidence) }))
      .filter((x) => x.title),
    transferableSkills: arr(r.transferableSkills)
      .map((x) => ({ skill: s(o(x).skill, 200), howItApplies: s(o(x).howItApplies) }))
      .filter((x) => x.skill),
    alignment: {
      fitLevel: FIT.includes(fit) ? fit : "partial",
      verdict: s(a.verdict),
      matches: arr(a.matches)
        .map((x) => ({ requirement: s(o(x).requirement, 300), evidence: s(o(x).evidence) }))
        .filter((x) => x.requirement),
    },
    gaps: arr(r.gaps)
      .map((x) => {
        const g = o(x);
        const sev = s(g.severity) as (typeof SEV)[number];
        return { gap: s(g.gap, 300), severity: SEV.includes(sev) ? sev : "medium", howToAddress: s(g.howToAddress) };
      })
      .filter((x) => x.gap),
    recruiterView: {
      firstImpression: s(rv.firstImpression),
      concerns: strs(rv.concerns, 6),
      whatWouldImpress: strs(rv.whatWouldImpress, 6),
    },
    preparationPlan: arr(r.preparationPlan)
      .map((x) => ({ action: s(o(x).action, 300), why: s(o(x).why) }))
      .filter((x) => x.action),
  };
}

function normalizeStar(v: unknown): StarAnswer | null {
  if (!isObj(v)) return null;
  const star = { situation: s(v.situation), task: s(v.task), action: s(v.action), result: s(v.result) };
  return star.situation || star.action ? star : null;
}

export function normalizeQuestions(raw: unknown): QuestionSet {
  const r = o(raw);
  const questions: InterviewQuestion[] = arr(r.questions)
    .map((x) => {
      const q = o(x);
      return {
        category: s(q.category, 80) || "General",
        question: s(q.question, 500),
        whyAsked: s(q.whyAsked, 600),
        answer: s(q.answer),
        star: normalizeStar(q.star),
        keyPoints: strs(q.keyPoints, 6),
        followUps: strs(q.followUps, 5),
        needsPersonalDetail: s(q.needsPersonalDetail, 600),
      };
    })
    .filter((q) => q.question && q.answer);
  return { questions };
}
