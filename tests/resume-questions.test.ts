import { describe, expect, it } from "vitest";
import { buildLocalExtract, buildLocalQuestions } from "../src/lib/localCareerCoach";
import { questionPool, resumeCoverage, resumeQuestions, startsWithVerb } from "../src/lib/resumeQuestions";
import { buildLocalPracticeDraft, iDid, inferFocus } from "../src/live/localCoach";
import { profileSources } from "../shared/copilot";

const RESUME = `[NAME]
Virtual Assistant | Customer Support

PROFESSIONAL SUMMARY
Customer service professional with three years in a BPO, now offering virtual assistant support to e-commerce stores.

WORK EXPERIENCE
Customer Service Representative | Teleperformance
June 2019 – March 2022
• Handled 60+ inbound calls and emails daily for a US telecom account
• Resolved billing concerns and escalated technical issues to tier 2
• Maintained a 92% customer satisfaction score

Freelance Virtual Assistant
Self-employed | April 2022 – Present
- Manage inbox and calendar for two small business owners
- Update Shopify product listings and track orders in Google Sheets

EDUCATION
Bachelor of Science in Business Administration
University of San Carlos
2015 – 2019

SKILLS
Google Workspace, Shopify, Canva, Zendesk

CERTIFICATIONS
• Google Workspace Essentials (Coursera, 2022)

ACHIEVEMENTS
• Top Performer, Q3 2021 (Teleperformance)
`;

const JOB = `E-commerce Virtual Assistant
We need someone to manage Shopify listings, answer customer emails in Gorgias, and keep order sheets in Google Sheets.`;

const FRESH = `[NAME]
OBJECTIVE
To start my career as a virtual assistant.

EDUCATION
BS Information Technology – Cebu Technological University (2020-2024)

PROJECTS
Sample social media calendar for a fictional bakery (practice project)

Skills: Google Sheets, Canva`;

const profile = buildLocalExtract({ resumeText: RESUME, jobText: JOB, extraSources: [] });
const fresh = buildLocalExtract({ resumeText: FRESH, jobText: "", extraSources: [] });
const RESUME_WORDS = /Teleperformance|Customer Service Representative|Freelance Virtual Assistant|Shopify|Google Workspace|Business Administration|Top Performer|60\+|92%|billing|inbox|Canva|Zendesk|E-commerce Virtual Assistant|Gorgias/;

describe("questions built from the resume", () => {
  it("starts with an introduction that names the person's real roles", () => {
    const qs = resumeQuestions(profile, { seed: 7 });
    expect(qs).toHaveLength(8);
    expect(qs[0].kind).toBe("intro");
    expect(qs[0].question).toBe("Can you walk me through your background, from Customer Service Representative to your work as a Freelance Virtual Assistant?");
  });

  it("asks about the person's own roles, results, training, studies, skills and the job", () => {
    const qs = resumeQuestions(profile, { seed: 7 });
    const personal = qs.filter((q) => RESUME_WORDS.test(q.question));
    expect(personal.length).toBeGreaterThanOrEqual(7);
    const kinds = new Set(qs.map((q) => q.kind));
    expect(kinds.has("duties")).toBe(true);
    expect([...kinds].some((k) => k === "highlight" || k === "achievement")).toBe(true);
  });

  it("finds the honest gap between the job and the resume", () => {
    const pool = questionPool(profile);
    expect(pool.some((q) => q.kind === "gap" && /Gorgias, which isn't on your resume/.test(q.question))).toBe(false); // Gorgias isn't in the known skills list
    expect(pool.some((q) => q.kind === "skill" && /This role needs Shopify, and it's on your resume/.test(q.question))).toBe(true);
    expect(pool.some((q) => q.kind === "motivation" && /E-commerce Virtual Assistant role/.test(q.question))).toBe(true);
  });

  it("turns result lines into 'I see you…' questions without inventing anything", () => {
    const pool = questionPool(profile);
    expect(pool.map((q) => q.question)).toContain("I see you handled 60+ inbound calls and emails daily for a US telecom account. Walk me through how you did that.");
    expect(pool.map((q) => q.question)).toContain("I see you maintained a 92% customer satisfaction score. Walk me through how you did that.");
  });

  it("points every question at real profile lines", () => {
    const sources = new Set(profileSources(profile).map((s) => s.text));
    for (const q of questionPool(profile)) for (const f of q.focus) expect(sources.has(f)).toBe(true);
  });

  it("gives a different set with a different seed, and the same set with the same seed", () => {
    const a = resumeQuestions(profile, { seed: 1 }).map((q) => q.question);
    const b = resumeQuestions(profile, { seed: 99 }).map((q) => q.question);
    expect(resumeQuestions(profile, { seed: 1 }).map((q) => q.question)).toEqual(a);
    expect(a).not.toEqual(b);
    expect(new Set(a).size).toBe(a.length);
  });

  it("uses studies and practice projects for someone with no work history", () => {
    const qs = resumeQuestions(fresh, { seed: 3 });
    expect(qs[0].question).toBe("Tell me about yourself, starting with your studies in BS Information Technology – Cebu Technological University.");
    expect(qs.some((q) => q.kind === "project")).toBe(true);
    expect(qs.some((q) => /responsibilities as/.test(q.question))).toBe(false);
  });

  it("summarises what the questions are built from", () => {
    expect(resumeCoverage(profile)).toMatchObject({ roles: 2, projects: 0, training: 1, education: 1, skills: 4, practiceOnly: false });
    expect(resumeCoverage(profile).results).toBeGreaterThanOrEqual(3);
  });

  it("makes the local prep brief from the resume too", () => {
    const role = buildLocalQuestions(profile, "role", "english").questions;
    const behavioral = buildLocalQuestions(profile, "behavioral", "english").questions;
    expect(role.filter((q) => RESUME_WORDS.test(q.question)).length).toBeGreaterThanOrEqual(3);
    expect(behavioral.some((q) => q.star !== null)).toBe(true);
    expect(role.every((q) => q.answer.length > 40)).toBe(true);
  });
});

describe("answers that use the exact resume line", () => {
  const draft = (q: string, opts = {}) => buildLocalPracticeDraft(profile, q, "english", "default", opts).answer;

  it("speaks resume lines as the person would say them", () => {
    expect(startsWithVerb("Handled 60+ calls")).toBe(true);
    expect(startsWithVerb("Manage inbox and calendar")).toBe(true);
    expect(startsWithVerb("Zendesk ticket handling")).toBe(false);
    expect(iDid("Handled 60+ calls daily.")).toBe("I handled 60+ calls daily");
    expect(iDid("Zendesk ticket handling for 3 brands")).toBe("I worked on Zendesk ticket handling for 3 brands");
    expect(iDid("Inbox management for two owners")).toBe("I worked on inbox management for two owners");
  });

  it("answers a duties question with that role's own bullet points", () => {
    const q = resumeQuestions(profile, { seed: 7 }).find((x) => x.kind === "duties")!;
    const a = draft(q.question, { focus: q.focus, focusKind: q.kind });
    expect(a).toMatch(/^As an? (Customer Service Representative at Teleperformance|Freelance Virtual Assistant), I /);
  });

  it("answers a result question in STAR shape around the real line", () => {
    const q = questionPool(profile).find((x) => x.kind === "highlight" && /60\+/.test(x.question))!;
    const a = draft(q.question, { focus: q.focus, focusKind: q.kind });
    expect(a).toContain("In my role as Customer Service Representative at Teleperformance");
    expect(a).toContain("I handled 60+ inbound calls and emails daily for a US telecom account");
    expect(a).toMatch(/\[describe the situation/);
    expect(a).toMatch(/The result was \[/);
  });

  it("recognises a live question about an employer on the resume", () => {
    expect(inferFocus(profile, "So what did you do at Teleperformance?")?.kind).toBe("duties");
    expect(inferFocus(profile, "What was the hardest problem you had at Teleperformance?")?.kind).toBe("challenge");
    const a = draft("So what did you do at Teleperformance?");
    expect(a).toMatch(/^As a Customer Service Representative at Teleperformance, I handled 60\+ inbound calls/);
  });

  it("calls a practice project practice", () => {
    const q = questionPool(fresh).find((x) => x.kind === "project")!;
    const a = buildLocalPracticeDraft(fresh, q.question, "english", "default", { focus: q.focus, focusKind: q.kind }).answer;
    expect(a).toMatch(/^This was a practice project/);
  });

  it("is honest about a skill the job needs but the resume doesn't show", () => {
    const a = draft("This role needs Gorgias, which isn't on your resume. How would you get up to speed?", { focusKind: "gap", focus: [] });
    expect(a).toMatch(/^Gorgias isn't on my resume yet, so I'll be honest about that/);
  });

  it("doesn't tell the same story twice in a row", () => {
    const first = buildLocalPracticeDraft(profile, "How do you handle customers?", "english");
    const second = buildLocalPracticeDraft(profile, "How do you handle customers?", "english", "default", { avoid: first.evidence.slice(0, 1) });
    expect(second.evidence[0]).not.toBe(first.evidence[0]);
  });

  it("never adds employers or tools that aren't in the profile", () => {
    const text = JSON.stringify(profile);
    for (const q of questionPool(profile)) {
      const a = draft(q.question, { focus: q.focus, focusKind: q.kind });
      for (const name of ["Amazon", "Upwork", "Accenture", "Concentrix", "HubSpot", "Gorgias"]) {
        if (!text.includes(name) && !q.question.includes(name)) expect(a).not.toContain(name);
      }
    }
  });
});

describe("resume questions: order and wording", () => {
  it("asks about the current job first and tidies course names", async () => {
    const { courseName } = await import("../src/lib/resumeQuestions");
    const profile = buildLocalExtract({ jobText: "", extraSources: [], resumeText: [
      "EXPERIENCE",
      "Sales Assistant",
      "SM Department Store | 2020 – 2022",
      "• Kept daily inventory counts for the shoe section",
      "Customer Service Representative",
      "Teleperformance Philippines | June 2022 – Present",
      "• Answered 60+ chat and email tickets a day in Zendesk with a 92% CSAT",
      "CERTIFICATIONS",
      "Shopify Store Management Course, 2024",
    ].join("\n") });
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const duties = resumeQuestions(profile, { seed }).find((q) => q.kind === "duties");
      expect(duties?.question).toContain("Customer Service Representative");
    }
    expect(courseName("Shopify Store Management Course, 2024")).toBe("the Shopify Store Management Course");
    expect(courseName("Google Data Analytics Certificate (Coursera, March 2023)")).toBe("the Google Data Analytics Certificate");
    expect(courseName("TESDA NC II in Bookkeeping – May 2021")).toBe("TESDA NC II in Bookkeeping");
  });
});

describe("question helper lines for resume questions", () => {
  it("uses the resume line, not generic how-would-you lines", async () => {
    const { resumeAwareDecode } = await import("../src/components/InterviewHelp");
    const { decodeQuestion } = await import("../src/live/intents");
    const q = resumeQuestions(profile, { seed: 3, count: 10 }).find((x) => x.kind === "highlight");
    expect(q).toBeTruthy();
    const d = resumeAwareDecode(q!.question, profile, undefined, q!.focus, q!.kind);
    expect(d.type).toBe("A story from your resume");
    const said = d.simple.join(" ").toLowerCase();
    const line = q!.focus[0].split(": ").slice(1).join(": ").toLowerCase().slice(0, 30);
    expect(said).toContain(line);
    expect(said).not.toMatch(/i'd confirm what you need/);
    expect(d.simple.length).toBeGreaterThan(0);
    expect(d.simple.length).toBeLessThanOrEqual(5);
    // A question with no resume focus keeps the normal question-type help.
    const plain = "How do you handle an angry customer?";
    expect(resumeAwareDecode(plain, profile)).toEqual(decodeQuestion(plain, profile));
  });
});

describe("background answer", () => {
  it("names the path without saying the job title twice", () => {
    const p = buildLocalExtract({ jobText: "", extraSources: [], resumeText: [
      "Customer Service Representative",
      "SUMMARY",
      "Customer service professional with two years of chat support.",
      "EXPERIENCE",
      "Customer Service Representative",
      "Teleperformance Philippines | June 2022 – Present",
      "• Answered 60+ chat and email tickets a day in Zendesk",
      "Sales Assistant",
      "SM Department Store | 2020 – 2022",
      "• Kept daily inventory counts for the shoe section",
    ].join("\n") });
    const q = "Can you walk me through your background, from Sales Assistant to your work as a Customer Service Representative?";
    const a = buildLocalPracticeDraft(p, q, "english").answer;
    expect(a).toContain("Before that, I worked as a Sales Assistant at SM Department Store.");
    expect(a).toContain("answered 60+ chat and email tickets");
    expect(a.match(/customer service representative/gi)?.length ?? 0).toBeLessThanOrEqual(1);
  });
});

describe("sample candidate wording", () => {
  it("never reads bracketed notes or raw resume headers aloud", async () => {
    const { DEMO_PROFILE } = await import("../src/live/demo");
    for (const seed of [1, 2, 3, 4]) {
      for (const q of resumeQuestions(DEMO_PROFILE, { seed, count: 8 })) {
        expect(q.question).not.toMatch(/\(/);
        const a = buildLocalPracticeDraft(DEMO_PROFILE, q.question, "english", "default", { focus: q.focus, focusKind: q.kind }).answer;
        expect(a).not.toMatch(/\((fictional|sample|20\d\d)/i);
        expect(a).not.toMatch(/practice project[^.]*practice project/i);
      }
    }
  });
});
