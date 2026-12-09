import { describe, expect, it } from "vitest";
import { DEMO_PROFILE, DEMO_FREE_QUESTIONS, isDemoProfile, isSafeDemoQuestion } from "../shared/demo-profile";

describe("fictional beginner interview demo", () => {
  it("uses a clearly labelled practice project rather than invented paid client history", () => {
    expect(DEMO_PROFILE.candidate.summary).toMatch(/No paid-client experience is claimed/i);
    expect(DEMO_PROFILE.candidate.experience[0].role).toMatch(/Self-initiated Practice Project/i);
    expect(DEMO_PROFILE.candidate.experience[0].organization).toMatch(/fictional/i);
    expect(DEMO_PROFILE.candidate.experience[0].highlights.join(" ")).not.toMatch(/12,000|six volunteer moderators|five years/i);
  });

  it("allows only the fixed fictional demo profile and its scripted questions", () => {
    expect(isDemoProfile(DEMO_PROFILE)).toBe(true);
    expect(DEMO_FREE_QUESTIONS.length).toBeGreaterThanOrEqual(6);
    expect(isSafeDemoQuestion(DEMO_FREE_QUESTIONS[0])).toBe(true);
    expect(isSafeDemoQuestion("Tell me about your real work history.")).toBe(false);
  });
});
