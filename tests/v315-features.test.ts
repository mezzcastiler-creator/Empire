// @vitest-environment happy-dom
// v3.15: job goals, interview formats and follow-ups, the automatic debrief, the VA Work Simulator,
// VA Task Help and My journey. All of these run on the device; these tests check the rules.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { DIFFICULTIES, QUESTION_TYPES, type CoachEvaluation, type CoachQuestion } from "../shared/coach";
import { TRACKS } from "../src/academy/catalog";
import { TOOL_CATALOG } from "../src/careers/catalog";
import { journeyPlan, journeySnapshot, type JourneyInput } from "../src/careers/journey";
import { SIM_TASKS, checkSubmission } from "../src/careers/simulator";
import { TASK_CATEGORIES, TASK_EXAMPLES, explainTask, findDeadlines, findFlags, questionsMessage, reviewDraft } from "../src/careers/taskHelp";
import { ROLES } from "../src/coach/bank";
import { addDebrief, buildDebrief, compareWithPrevious, loadDebriefs } from "../src/coach/debrief";
import { followUpFor } from "../src/coach/followup";
import { FORMATS, allFormatQuestions, formatQuestions, nextLevel } from "../src/coach/formats";
import { addEntry, loadHistory, type HistoryEntry } from "../src/coach/history";
import { cleanGoal, goalQuestions, goalReadiness, goalSkills, loadGoals, maskedResume, newGoal, removeGoal, saveGoals } from "../src/goals/goals";
import { PAGE_PATHS } from "../shared/page-meta";
import { pathFor, routeFromLocation } from "../src/lib/routes";

const trackIds = new Set(TRACKS.map((t) => t.id));
const src = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

const JOB_A = "We are hiring a Social Media VA. You will create Canva graphics, schedule Instagram and Facebook posts, write captions and reply to comments. Experience with Meta Business Suite is a plus. Report weekly engagement in Google Sheets.";
const JOB_B = "Executive Assistant needed to manage the CEO's Google Calendar across time zones, organise the inbox in Gmail, book travel and prepare meeting notes in Google Docs.";
const RESUME = "Maria Santos\nmaria.santos@example.com · +63 917 123 4567\nSocial media assistant for a bakery: made Canva posts and wrote captions for Instagram. Kept a content calendar in Google Sheets.";

const evaluation = (overall: number, star: CoachEvaluation["star"] = null): CoachEvaluation => ({
  overall, scores: { relevance: 7, structure: 6, clarity: 7, confidence: 6, grammar: 8 }, verdict: "", didWell: [], improve: [], grammarFixes: [], star, betterAnswer: "", nextStep: "", source: "quick-check",
});
const entry = (over: Partial<HistoryEntry>): HistoryEntry => ({
  id: Math.random().toString(16).slice(2, 14), at: "2026-12-10T10:00:00.000Z", role: "General VA", type: "behavioral", difficulty: "beginner",
  question: "Tell me about a time you fixed a mistake.", answer: "", overall: 60, scores: { relevance: 6, structure: 6, clarity: 6, confidence: 6, grammar: 6 }, topTip: "Add a result.", source: "quick-check", ...over,
});

beforeEach(() => localStorage.clear());

describe("job goal workspace", () => {
  it("finds the skills each job asks for, and only from that job", () => {
    const a = { ...newGoal({ title: "Social Media VA", company: "Bakery", jobText: JOB_A }), resume: maskedResume(RESUME) };
    const b = newGoal({ title: "Executive Assistant", company: "Startup", jobText: JOB_B });
    const skillsA = goalSkills(a).map((s) => s.name);
    const skillsB = goalSkills(b).map((s) => s.name);
    expect(skillsA.join(" ")).toMatch(/Canva/);
    expect(skillsB.join(" ")).not.toMatch(/Canva/);
    expect(goalSkills(a).filter((s) => s.inResume).length).toBeGreaterThan(0);
    for (const skill of [...goalSkills(a), ...goalSkills(b)]) expect(trackIds.has(skill.track), skill.track).toBe(true);
  });

  it("asks questions from the job and resume of that goal only", () => {
    const a = { ...newGoal({ title: "Social Media VA", company: "Sunny Bakes", jobText: JOB_A }), resume: maskedResume(RESUME) };
    const b = newGoal({ title: "Executive Assistant", company: "Northwind", jobText: JOB_B });
    const qa = goalQuestions(a).map((q) => q.text).join("\n");
    const qb = goalQuestions(b).map((q) => q.text).join("\n");
    expect(qa).toMatch(/Sunny Bakes/);
    expect(qb).not.toMatch(/Sunny Bakes|Canva|bakery/i);
    expect(goalQuestions(a).length).toBeLessThanOrEqual(14);
    for (const q of goalQuestions(a)) expect(QUESTION_TYPES).toContain(q.type);
  });

  it("masks contact details before a resume is saved with a goal", () => {
    const saved = maskedResume(RESUME, "cv.pdf");
    expect(saved?.text).not.toMatch(/maria\.santos@example\.com|917 123 4567/);
    expect(saved?.masked).toBeGreaterThan(0);
    expect(maskedResume("   ")).toBeNull();
  });

  it("keeps the readiness estimate between 0 and 100", () => {
    const empty = goalReadiness(newGoal({ title: "VA", company: "" }), { answers: 0, average: null, reports: 0 });
    expect(empty.score).toBe(0);
    expect(empty.band).toBe("Just started");
    const full = { ...newGoal({ title: "VA", company: "", jobText: JOB_A }), resume: maskedResume(RESUME), checklist: { company: true, stories: true, proof: true, rate: true, questions: true, setup: true } };
    const r = goalReadiness(full, { answers: 20, average: 100, reports: 5 });
    expect(r.score).toBeGreaterThan(60);
    expect(r.score).toBeLessThanOrEqual(100);
  });

  it("reads stored goals defensively", () => {
    expect(cleanGoal({ id: "../../etc", title: "x" })).toBeNull();
    expect(cleanGoal(null)).toBeNull();
    const g = cleanGoal({ id: "abc123def", title: "T".repeat(500), status: "Hacked", docs: [{ id: "d1", name: "n", text: "t" }, "bad"] });
    expect(g?.title.length).toBe(90);
    expect(g?.status).toBe("Preparing");
    expect(g?.docs).toHaveLength(1);
  });

  it("deletes one goal with its reports and leaves other goals alone", () => {
    const a = newGoal({ title: "A", company: "" });
    const b = newGoal({ title: "B", company: "" });
    saveGoals([a, b]);
    addEntry(entry({ id: "aaaaaaaaaaaa", goalId: a.id }));
    const base = buildDebrief([entry({})], { role: "General VA", format: "goal", difficulty: "beginner", skipped: 0 })!;
    addDebrief({ ...base, id: "r-a", goalId: a.id });
    addDebrief({ ...base, id: "r-b", goalId: b.id });
    const result = removeGoal(a.id);
    expect(result.saved).toBe(true);
    expect(loadGoals().map((g) => g.id)).toEqual([b.id]);
    expect(loadDebriefs().map((d) => d.id)).toEqual(["r-b"]);
    expect(loadHistory().find((h) => h.id === "aaaaaaaaaaaa")?.goalId).toBeUndefined();
  });
});

describe("mock interview roles, formats and follow-ups", () => {
  it("covers the ten VA roles the plan asks for (existing role names kept)", () => {
    for (const role of ["General Virtual Assistant", "Executive Assistant", "Social Media Manager", "Graphic Design VA", "E-commerce Assistant", "Customer Support", "Lead Generation Specialist", "Video Editing VA", "Real Estate VA", "Data Entry VA"]) {
      expect(ROLES as readonly string[], role).toContain(role);
    }
  });

  it("has questions for every format, role and level, stored as a known question type", () => {
    for (const format of FORMATS.map((f) => f.id)) {
      for (const level of DIFFICULTIES) {
        const list = formatQuestions(format, "Real Estate VA", level);
        expect(list.length, `${format}/${level}`).toBeGreaterThan(0);
        for (const q of list) {
          expect(QUESTION_TYPES).toContain(q.type);
          expect(q.id).toMatch(/^[A-Za-z0-9_-]+$/);
        }
      }
    }
    const ids = allFormatQuestions().map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("moves the level up after a strong answer and down after a weak one", () => {
    expect(nextLevel("beginner", 85)).toBe("intermediate");
    expect(nextLevel("advanced", 95)).toBe("advanced");
    expect(nextLevel("intermediate", 40)).toBe("beginner");
    expect(nextLevel("intermediate", 65)).toBe("intermediate");
  });

  it("asks one follow-up for what the answer left out, and never a follow-up to a follow-up", () => {
    const q: CoachQuestion = { id: "b-1", text: "Tell me about a time you missed a deadline.", type: "behavioral", difficulty: "beginner", role: "General VA", lookFor: "", source: "bank" };
    const fu = followUpFor(q, "I told my client early and worked late.", evaluation(60, { situation: true, task: true, action: true, result: false }));
    expect(fu?.text).toMatch(/result/i);
    expect(fu?.id).toBe("fu-b-1");
    expect(followUpFor(fu!, "It worked.", evaluation(60))).toBeNull();
    const salary = followUpFor({ ...q, id: "s-1", type: "hr", format: "salary" }, "Six dollars an hour.", evaluation(70));
    expect(salary?.text).toMatch(/can't meet/i);
  });
});

describe("automatic debrief", () => {
  it("builds a report with strongest and weakest answers and a next session", () => {
    const report = buildDebrief([
      entry({ question: "Q1", overall: 82, answer: "On 3 May I fixed 40 rows in the sheet and told the client." }),
      entry({ question: "Q2", overall: 48, answer: "I did my best." }),
    ], { role: "General VA", format: "behavioral", difficulty: "intermediate", skipped: 1 })!;
    expect(report.answered).toBe(2);
    expect(report.skipped).toBe(1);
    expect(report.overall).toBe(65);
    expect(report.strongest?.question).toBe("Q1");
    expect(report.weakest?.question).toBe("Q2");
    expect(report.missed.join(" ")).toMatch(/very short/);
    expect(report.nextSession.text).toMatch(/^Next time/);
    expect(buildDebrief([], { role: "x", format: "mixed", difficulty: "beginner", skipped: 0 })).toBeNull();
  });

  it("compares only with earlier reports for the same job goal", () => {
    const base = buildDebrief([entry({ overall: 50 })], { role: "VA", format: "goal", difficulty: "beginner", skipped: 0, goalId: "g1" })!;
    const other = { ...base, id: "o", goalId: "g2", overall: 90, at: "2026-12-01T00:00:00.000Z" };
    const earlier = { ...base, id: "e", overall: 40, at: "2026-12-02T00:00:00.000Z" };
    const now = { ...base, id: "n", overall: 70, at: "2026-12-05T00:00:00.000Z" };
    const cmp = compareWithPrevious(now, [now, other, earlier]);
    expect(cmp?.previous.id).toBe("e");
    expect(cmp?.overall).toBe(30);
  });

  it("labels scores as coaching estimates, not hiring predictions", () => {
    const coach = src("src/components/InterviewCoach.tsx");
    expect(coach).toMatch(/coaching estimates/i);
    expect(coach).toMatch(/not a prediction of whether you'll be hired|don't predict whether you'll be hired/);
  });
});

describe("VA Work Simulator", () => {
  it("has nine fictional tasks with a full brief, rubric and real learning paths", () => {
    expect(SIM_TASKS).toHaveLength(9);
    expect(new Set(SIM_TASKS.map((t) => t.id)).size).toBe(9);
    for (const task of SIM_TASKS) {
      expect(task.instructions.length, task.id).toBeGreaterThan(2);
      expect(task.rubric.length, task.id).toBeGreaterThan(3);
      expect(trackIds.has(task.track), task.track).toBe(true);
      for (const r of task.resources) if (r.track) expect(trackIds.has(r.track), r.track).toBe(true);
    }
  });

  it("gives every sample answer a full score and an empty answer a low one", () => {
    for (const task of SIM_TASKS) {
      expect(checkSubmission(task, task.sample).score, task.id).toBe(100);
      expect(checkSubmission(task, "").score, task.id).toBeLessThan(50);
    }
  });
});

describe("VA Task Help", () => {
  it("recognises the kind of task in each example", () => {
    const kinds = TASK_EXAMPLES.map((e) => explainTask(e.text).categories.map((c) => c.id));
    expect(kinds[0]).toContain("email");
    expect(kinds[1]).toContain("sheets");
    expect(kinds[2].some((k) => k === "social" || k === "canva")).toBe(true);
    expect(kinds[3]).toContain("calendar");
    for (const c of TASK_CATEGORIES) expect(trackIds.has(c.track), c.track).toBe(true);
  });

  it("warns about logins, one-time codes and money", () => {
    expect(findFlags("My login is in the email, plus the OTP I'll forward.").map((f) => f.title)).toContain("Logins and codes");
    expect(findFlags("Pay the training fee by GCash first.").map((f) => f.level)).toContain("high");
    expect(findFlags("Please format the report.")).toEqual([]);
  });

  it("explains deadlines and time zones", () => {
    const notes = findDeadlines("Send it EOD, by Friday 5 PM EST.").join(" ");
    expect(notes).toMatch(/end of the day/);
    expect(notes).toMatch(/EST/);
  });

  it("turns requests into a to-do list and a questions message", () => {
    const result = explainTask(TASK_EXAMPLES[0].text);
    expect(result.actions.length).toBeGreaterThan(0);
    expect(result.terms.map((t) => t.term).join(" ")).toMatch(/EOD/);
    expect(questionsMessage(result.questions)).toMatch(/^Hi \[Client's name\],/);
  });

  it("checks a draft for what clients notice first", () => {
    const bad = reviewDraft("send it ASAP!! [name] the the report", "message");
    expect(bad.filter((c) => !c.ok).map((c) => c.id)).toEqual(expect.arrayContaining(["greeting", "placeholders", "exclaim", "repeat", "asap"]));
    const good = reviewDraft("Hi Ana,\n\nThe report is ready and attached. I'll send the next update by Friday 3 PM PHT. Please let me know if you'd like any changes.\n\nKind regards,\nJo", "message");
    expect(good.every((c) => c.ok)).toBe(true);
  });

  it("says plainly that screenshots aren't read and nothing is saved", () => {
    const page = src("src/components/TaskHelp.tsx");
    expect(page).toMatch(/can't read pictures yet/);
    expect(page).toMatch(/nothing you paste is saved or sent anywhere/);
    expect(page).not.toMatch(/getDisplayMedia/);
  });
});

describe("My journey", () => {
  const empty: JourneyInput = { niche: {}, skills: {}, lessons: 0, plannerDays: 0, sprintDone: 0, portfolio: [], applications: [], mockStarted: 0, simulator: {}, history: [], debriefs: [], goals: [], today: "2026-12-16" };

  it("starts at zero and suggests the first steps", () => {
    const snap = journeySnapshot(empty);
    expect(snap.overall).toBe(0);
    expect(snap.band).toBe("Just started");
    const plan = journeyPlan(empty);
    expect(plan[0].id).toBe("niche");
    expect(plan.length).toBeLessThanOrEqual(5);
  });

  it("stays within 0 to 100 however much is done", () => {
    const lots: JourneyInput = {
      ...empty,
      niche: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [i, 0])),
      skills: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`s${i}`, 4])),
      lessons: 200, plannerDays: 30, sprintDone: 999, mockStarted: 9,
      portfolio: Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, title: "t", practice: true, niche: "", brief: "", process: "", tools: "", deliverable: "", link: "" })),
      simulator: Object.fromEntries(SIM_TASKS.map((t) => [t.id, { text: "x", at: "2026-12-10T00:00:00Z", score: 100, passed: [] }])),
      history: Array.from({ length: 30 }, (_, i) => entry({ id: `h${i}`, overall: 100 })),
      applications: Array.from({ length: 20 }, (_, i) => ({ id: `a${i}`, role: "VA", where: "", link: "", applied: "2026-12-01", status: "Applied", followUp: "2026-12-30", notes: "" })),
      goals: [newGoal({ title: "VA", company: "", jobText: JOB_A })],
    };
    const snap = journeySnapshot(lots);
    for (const pillar of snap.pillars) {
      expect(pillar.score).toBeGreaterThanOrEqual(0);
      expect(pillar.score).toBeLessThanOrEqual(100);
    }
    expect(snap.overall).toBeLessThanOrEqual(100);
    expect(snap.overall).toBeGreaterThanOrEqual(80);
  });

  it("explains that readiness is a coaching estimate, not a hiring prediction", () => {
    const page = src("src/components/CareerJourney.tsx");
    expect(page).toMatch(/coaching estimate/);
    expect(page).toMatch(/doesn't predict whether you'll be hired/);
  });
});

describe("new pages and tools", () => {
  it("adds the two new career tools", () => {
    const ids = TOOL_CATALOG.map((t) => t.id);
    expect(ids).toContain("simulator");
    expect(ids).toContain("taskhelp");
  });

  it("gives job goals and My journey their own addresses", () => {
    expect(pathFor("goals")).toBe("/goals");
    expect(pathFor("journey")).toBe("/journey");
    expect(routeFromLocation("/journey").view).toBe("journey");
    expect(PAGE_PATHS).toEqual(expect.arrayContaining(["/goals", "/journey"]));
    const sitemap = src("public/sitemap.xml");
    expect(sitemap).toMatch(/\/goals</);
    expect(sitemap).toMatch(/\/journey</);
  });

  it("shows the how-it-works demo as a labelled sample with controls and captions", () => {
    const demo = src("src/components/landing/LiveCallShowcase.tsx");
    expect(demo).toMatch(/[Ss]ample/);
    expect(demo).toMatch(/aria-pressed|Pause|pause/);
    expect(demo).toMatch(/[Cc]aption/);
    expect(demo).toMatch(/prefers-reduced-motion|reducedMotion|useReducedMotion|motion/);
    expect(demo).not.toMatch(/<audio|autoplay/i);
  });

  it("adds no payment method other than GCash QR", () => {
    for (const file of ["src/components/GoalWorkspace.tsx", "src/components/CareerJourney.tsx", "src/components/WorkSimulator.tsx", "src/components/TaskHelp.tsx", "src/components/landing/LiveCallShowcase.tsx"]) {
      expect(src(file), file).not.toMatch(/paymongo|credit card checkout|bank transfer/i);
    }
  });
});
