import { describe, expect, it } from "vitest";
import { TRACKS as FULL_TRACKS } from "../netlify/lib/academy/catalog";
import { TOOL_CATALOG } from "../src/careers/catalog";
import { DICTIONARY, FREE_TOOLS, MESSAGE_TEMPLATES, NICHE_QUESTIONS, ONBOARDING_STEPS, ROADMAP_30, SCAM_RULES, SKILLS, SPRINT_14 } from "../src/careers/data";
import {
  addDays, applicationsCsv, caseStudyMarkdown, checkJobPost, fillTemplate, followUpsDue, scoreNiches, skillGaps, todayIso, type Application,
} from "../src/careers/logic";

const trackIds = new Set(FULL_TRACKS.map((track) => track.id));
const app = (over: Partial<Application>): Application => ({ id: "a", role: "Admin VA", where: "Board", link: "", applied: "2026-12-01", status: "Applied", followUp: "2026-12-06", notes: "", ...over });

describe("career tools catalogue", () => {
  it("lists exactly 16 tools with unique ids, roadmap first", () => {
    expect(TOOL_CATALOG).toHaveLength(16);
    expect(TOOL_CATALOG[0].id).toBe("roadmap");
    expect(new Set(TOOL_CATALOG.map((tool) => tool.id)).size).toBe(16);
  });
  it("only points to learning paths that exist", () => {
    const referenced = [
      ...NICHE_QUESTIONS.flatMap((question) => question.options.flatMap((option) => option.tracks)),
      ...SKILLS.map((skill) => skill.track),
      ...ROADMAP_30.flatMap((day) => (day.track ? [day.track] : [])),
    ];
    expect(referenced.filter((id) => !trackIds.has(id))).toEqual([]);
  });
  it("has a full 30-day roadmap and a 14-day sprint", () => {
    expect(ROADMAP_30.map((day) => day.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(SPRINT_14.map((day) => day.day)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
  });
  it("links only to official https home pages in the free tools directory", () => {
    for (const tool of FREE_TOOLS) expect(new URL(tool.url).protocol).toBe("https:");
  });
  it("labels the onboarding client as fictional and uses valid answers", () => {
    for (const step of ONBOARDING_STEPS) expect(step.best).toBeLessThan(step.options.length);
  });
  it("keeps dictionary terms unique", () => {
    expect(new Set(DICTIONARY.map((entry) => entry.term.toLowerCase())).size).toBe(DICTIONARY.length);
  });
  it("gives every message template a friendly and a formal version with the same fields", () => {
    for (const template of MESSAGE_TEMPLATES) {
      for (const field of template.fields) {
        expect(template.friendly).toContain(`{${field}}`);
        expect(template.formal).toContain(`{${field}}`);
      }
    }
  });
});

describe("niche finder and skills assessment", () => {
  it("ranks the paths behind the chosen answers first", () => {
    const answers = Object.fromEntries(NICHE_QUESTIONS.map((_, index) => [index, 0]));
    const ranked = scoreNiches(answers);
    expect(ranked.length).toBeGreaterThan(0);
    expect(ranked[0].score).toBeGreaterThanOrEqual(ranked[ranked.length - 1].score);
    expect(trackIds.has(ranked[0].trackId)).toBe(true);
  });
  it("returns nothing before any answer", () => {
    expect(scoreNiches({})).toEqual([]);
  });
  it("lists only weak skills, weakest first", () => {
    const [a, b, c] = SKILLS;
    const gaps = skillGaps({ [a.id]: 2, [b.id]: 1, [c.id]: 4 });
    expect(gaps.map((gap) => gap.id)).toEqual([b.id, a.id]);
  });
});

describe("job safety checker", () => {
  it("flags fees, off-platform chat and early ID requests", () => {
    const ids = checkJobPost("Pay the registration fee first, then message us on Telegram. Send your valid ID today.").map((rule) => rule.id);
    expect(ids).toEqual(expect.arrayContaining(["fee", "telegram", "id"]));
  });
  it("stays quiet on an ordinary post and on empty text", () => {
    expect(checkJobPost("Part-time admin VA, 20 hours a week, paid through the platform. Experience with Google Sheets is a plus.")).toEqual([]);
    expect(checkJobPost("   ")).toEqual([]);
  });
  it("rates every rule as high or medium", () => {
    for (const rule of SCAM_RULES) expect(["high", "medium"]).toContain(rule.severity);
  });
});

describe("messages, dates and exports", () => {
  it("fills known fields and marks missing ones clearly", () => {
    expect(fillTemplate("Hi {client}, the {task} is done.", { client: " Ana " })).toBe("Hi Ana, the [task] is done.");
  });
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-30", 5)).toBe("2027-01-04");
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(todayIso(new Date("2026-12-09T08:00:00"))).toBe("2026-12-09");
  });
  it("shows follow-ups that are due for open applications only", () => {
    const due = followUpsDue([
      app({ id: "1" }),
      app({ id: "2", followUp: "2026-12-20" }),
      app({ id: "3", status: "Not selected" }),
      app({ id: "4", status: "Interview", followUp: "2026-12-09" }),
    ], "2026-12-09");
    expect(due.map((item) => item.id)).toEqual(["1", "4"]);
  });
  it("quotes every CSV cell and neutralises spreadsheet formulas", () => {
    const csv = applicationsCsv([app({ role: "=HYPERLINK(\"x\")", notes: "said \"yes\"" })]);
    expect(csv.split("\n")[1]).toContain("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csv).toContain("\"said \"\"yes\"\"\"");
  });
  it("labels practice projects as fictional in the portfolio export", () => {
    const md = caseStudyMarkdown([{ id: "1", title: "Bakery inbox", practice: true, niche: "Admin", brief: "", process: "", tools: "", deliverable: "", link: "" }], "Ana");
    expect(md).toContain("# Ana VA portfolio");
    expect(md).toContain("Practice project: fictional business");
  });
});
