import { describe, expect, it } from "vitest";
import { findNames, findNumbers, nameKnown, normalizeSuggestion, profileSources, verifyAnswer } from "../shared/copilot";
import { DEMO_PROFILE, DEMO_QUESTIONS } from "../src/live/demo";
import { COMMUNITY_PROFILE } from "./fixtures/community-profile";

// Engine tests use a fictional experienced profile; the beginner demo profile is checked separately below.
const P = COMMUNITY_PROFILE;
const v = (answer: string, claims: { text: string; source: string }[], question = "Tell me about your experience") =>
  verifyAnswer({ answer, claims, question, profile: P });

describe("source lines", () => {
  it("numbers profile lines and keeps the organisation on each highlight", () => {
    const src = profileSources(P);
    expect(src[0].id).toBe("S1");
    expect(src.find((x) => x.text.includes("12,000"))?.text).toMatch(/Harborlight Labs/);
  });
});

describe("entity extraction", () => {
  it("finds standalone numbers and word numbers but not Web3", () => {
    expect(findNumbers("Web3 work with 12,000 members, six mods and 40% growth")).toEqual(["12,000", "40%", "six"]);
  });
  it("finds mid-sentence names and skips sentence-initial words", () => {
    expect(findNames("Honestly I used Google Analytics at Acme Corp. Sure.")).toEqual(["Google Analytics", "Acme Corp"]);
  });
  it("matches multi-word names word by word", () => {
    expect(nameKnown("Harborlight Labs", "community manager at harborlight labs (fictional)")).toBe(true);
    expect(nameKnown("Google Analytics", "skills: google sheets")).toBe(false);
  });
});

describe("claim verification", () => {
  it("fully supported answer is strong", () => {
    const r = v("At Harborlight Labs I managed Telegram and Discord communities of about 12,000 members.", [
      { text: "managed Telegram and Discord communities of about 12,000 members", source: "S4" },
    ]);
    expect(r.support).toBe("strong");
    expect(r.evidence[0]).toMatch(/12,000 members/);
  });

  it("flags an invented organisation", () => {
    const r = v("At Harborlight Labs and later at Coinbase I managed communities of about 12,000 members.", [
      { text: "managed communities of about 12,000 members", source: "S4" },
    ]);
    expect(r.unsupported.some((u) => u.kind === "name" && u.text === "Coinbase")).toBe(true);
    expect(r.support).toBe("partial");
  });

  it("flags an invented tool", () => {
    const r = v("I tracked engagement in Mixpanel every week.", [{ text: "tracked engagement in Mixpanel every week", source: "S7" }]);
    expect(r.unsupported.some((u) => u.text.includes("Mixpanel"))).toBe(true);
    expect(r.support).not.toBe("strong");
  });

  it("flags an invented number in a cited claim", () => {
    const r = v("I trained 20 volunteer moderators.", [{ text: "trained 20 volunteer moderators", source: "S5" }]);
    expect(r.unsupported.some((u) => u.kind === "number")).toBe(true);
    expect(r.verified).toHaveLength(0);
    expect(r.support).toBe("none");
  });

  it("flags a wrong date", () => {
    const r = v("I've been a community manager since 2017.", [{ text: "community manager since 2017", source: "S3" }]);
    expect(r.unsupported.some((u) => u.kind === "date")).toBe(true);
  });

  it("flags responsibilities with no source", () => {
    const r = v("I also managed the paid ads budget.", [{ text: "managed the paid ads budget", source: "" }]);
    expect(r.unsupported[0].kind).toBe("claim");
    expect(r.support).toBe("none");
  });

  it("rejects a cited line that doesn't say the claim", () => {
    const r = v("I ran a hackathon.", [{ text: "ran a hackathon for developers", source: "S10" }]);
    expect(r.verified).toHaveLength(0);
  });

  it("rejects citations to non-existent lines", () => {
    const r = v("I led a team.", [{ text: "led a team", source: "S99" }]);
    expect(r.unsupported[0].reason).toMatch(/isn't in your profile/);
  });

  it("flags tools taken from the job posting, not the profile", () => {
    const r = v("I write SQL queries for reports.", [{ text: "write SQL queries", source: "" }]);
    expect(r.unsupported.some((u) => u.kind === "job-only" && u.text === "SQL")).toBe(true);
  });

  it("allows naming the target company when explaining motivation", () => {
    const r = v("I'd love to bring my moderation experience to Lumora Protocol.", [
      { text: "moderation experience", source: "S11" },
    ], "Why Lumora Protocol?");
    expect(r.unsupported.filter((u) => u.kind === "name")).toHaveLength(0);
  });

  it("never labels an answer strong when an independent scan finds an unverified figure", () => {
    const r = v("I managed communities of about 12,000 members and grew them 300%.", [
      { text: "managed communities of about 12,000 members", source: "S4" },
    ]);
    expect(r.support).toBe("partial");
    expect(r.unsupported.some((u) => u.text === "300%")).toBe(true);
  });
});

describe("uncited factual statement checks", () => {
  it("flags factual past-tense statements omitted from the claims array", () => {
    const r = v("I led a team of 10 people.", []);
    expect(r.unsupported.some((u) => u.kind === "claim" && u.reason.includes("no matching source-backed claim"))).toBe(true);
    expect(r.unsupported.some((u) => u.kind === "number" && u.text === "10")).toBe(true);
  });

  it("does not treat future intentions as completed experience", () => {
    const r = v("I would learn your analytics tools and contribute to the team.", []);
    expect(r.unsupported.some((u) => u.kind === "claim")).toBe(false);
  });
});

describe("normalizeSuggestion", () => {
  it("ignores the model's own support claim and drops unsafe alternatives", () => {
    const s = normalizeSuggestion(
      {
        answer: "I built SQL dashboards at Google for 3 years.",
        keyPoints: [],
        claims: [{ text: "built SQL dashboards at Google", source: "S11" }],
        support: "strong",
        missingEvidence: "",
        alternative: "I can't claim SQL, but I prepared weekly engagement reports at Harborlight Labs for 9 teams.",
      },
      P,
      "Have you used SQL?",
    );
    expect(s.support).toBe("none");
    expect(s.alternative).toBe(""); // alternative itself contained an unverified number
    expect(s.missingEvidence).toMatch(/Nothing in your profile/);
  });

  it("keeps a safe honest alternative when support is partial", () => {
    const s = normalizeSuggestion(
      {
        answer: "Yes, I used Mixpanel daily and prepared weekly engagement reports.",
        keyPoints: [],
        claims: [{ text: "prepared weekly engagement reports", source: "S7" }],
        missingEvidence: "No analytics tools listed.",
        alternative: "Dedicated analytics tools aren't listed in my current profile. My documented work includes the weekly engagement reports I prepared for the marketing lead.",
        alternativeClaims: [{ text: "prepared weekly engagement reports for the marketing lead", source: "S7" }],
      },
      P,
      "Which analytics tools have you used?",
    );
    expect(s.support).toBe("partial");
    expect(s.alternative).toMatch(/aren't listed/);
  });

  it("all illustrative demo answers verify without invented names, numbers or dates", () => {
    for (const q of DEMO_QUESTIONS) {
      const s = normalizeSuggestion(q.illustrative, DEMO_PROFILE, q.question);
      const invented = s.unsupported.filter((u) => u.kind !== "claim");
      expect(invented, q.question).toEqual([]);
      expect(s.verified.length, q.question).toBeGreaterThan(0);
    }
  });
});
