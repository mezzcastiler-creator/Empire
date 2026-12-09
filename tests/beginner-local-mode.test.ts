import { describe, expect, it } from "vitest";
import { buildLocalAnalysis, buildLocalExtract, buildLocalQuestions } from "../src/lib/localCareerCoach";
import { buildLocalPracticeDraft } from "../src/live/localCoach";
import { scoreQuestion } from "../src/live/questionDetect";
import { TRACKS, TOOLKIT } from "../netlify/lib/academy/catalog";
import { DEMO_PROFILE } from "../shared/demo-profile";

describe("beginner-first Academy", () => {
  it("places a zero-experience roadmap before specialist tracks", () => {
    expect(TRACKS[0].id).toBe("start-here-zero-to-va");
    expect(TRACKS[0].lessons.length).toBeGreaterThanOrEqual(15);
  });

  it("provides first-step tool kits for the specialist paths", () => {
    const missing = TRACKS.filter((track) => track.id !== "start-here-zero-to-va" && !track.starterKit);
    expect(missing).toEqual([]);
    expect(TOOLKIT.length).toBeGreaterThan(10);
  });
});

describe("local interview practice", () => {
  it("organises resume text without inventing work experience or sending it to Gemini", () => {
    const profile = buildLocalExtract({
      resumeText: "Jordan Lee\nProfessional Summary\nEntry-level applicant interested in customer support.\nSkills\nGoogle Sheets, Email Support, Written Communication\nEducation\nBachelor of Arts",
      jobText: "Customer Support VA\nReply to customer emails\nUse Google Sheets",
      extraSources: [],
    });
    expect(profile.candidate.skills).toContain("Google Sheets");
    expect(profile.candidate.experience).toEqual([]);
    expect(profile.sourceNotes.some((note) => note.includes("not sent to Gemini"))).toBe(true);
  });

  it("builds an honest local answer draft from profile evidence", () => {
    const draft = buildLocalPracticeDraft(DEMO_PROFILE, "What experience do you have with Google Sheets?", "english");
    expect(draft.answer.length).toBeGreaterThan(40);
    expect(draft.evidence.length).toBeGreaterThan(0);
    expect(draft.verified).toEqual([]);
    expect(draft.missingEvidence).toContain("local practice draft");
    const duration = buildLocalPracticeDraft(DEMO_PROFILE, "How long have you been doing this work?", "english");
    expect(duration.answer).toContain("[your accurate length of experience]");
  });

  it("builds local interview questions and a non-recruiter-score profile review", () => {
    const questions = buildLocalQuestions(DEMO_PROFILE, "behavioral", "english");
    const analysis = buildLocalAnalysis(DEMO_PROFILE);
    expect(questions.questions.length).toBeGreaterThanOrEqual(5);
    expect(analysis.alignment.fitLevel).toBe("partial");
    expect(analysis.alignment.verdict).toContain("not an AI recruiter score");
  });

  it("flags incomplete speech-recognition fragments for confirmation", () => {
    expect(scoreQuestion("how could you manage being a ba").level).toBe("uncertain");
    expect(scoreQuestion("How long have you been in this world").level).toBe("likely");
  });
});
