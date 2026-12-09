import { describe, expect, it } from "vitest";
import { TRACKS, TOOLKIT } from "../src/academy/catalog";
import { ACADEMY_COUNTS } from "../src/academy/counts";

describe("VA Academy content library", () => {
  it("contains the expected range of learning paths and practical lessons", () => {
    expect(TRACKS).toHaveLength(34);
    expect(TRACKS.reduce((sum, track) => sum + track.lessons.length, 0)).toBe(88);
    expect(TOOLKIT).toHaveLength(31);
  });

  it("keeps the home-page headline numbers in step with the catalogue", () => {
    expect(ACADEMY_COUNTS.paths).toBe(TRACKS.length);
    expect(ACADEMY_COUNTS.lessons).toBe(TRACKS.reduce((sum, track) => sum + track.lessons.length, 0));
    expect(ACADEMY_COUNTS.templates).toBe(TOOLKIT.length);
  });

  it("uses unique identifiers across tracks, lessons, and templates", () => {
    const ids = [
      ...TRACKS.map((track) => track.id),
      ...TRACKS.flatMap((track) => track.lessons.map((lesson) => lesson.id)),
      ...TOOLKIT.map((item) => item.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every learning path a beginner starter kit", () => {
    expect(TRACKS.every((track) => track.starterKit && track.starterKit.tools.length > 0 && track.starterKit.firstProject)).toBe(true);
  });

  it("keeps every knowledge check answer within its option list", () => {
    for (const track of TRACKS) {
      for (const lesson of track.lessons) {
        expect(lesson.quiz.options.length).toBeGreaterThanOrEqual(2);
        expect(lesson.quiz.answer).toBeGreaterThanOrEqual(0);
        expect(lesson.quiz.answer).toBeLessThan(lesson.quiz.options.length);
      }
    }
  });

  it("includes a goal, exercise, and learning content in every lesson", () => {
    for (const track of TRACKS) {
      for (const lesson of track.lessons) {
        expect(lesson.goal.trim().length).toBeGreaterThan(20);
        expect(lesson.exercise.trim().length).toBeGreaterThan(20);
        expect(lesson.sections.length).toBeGreaterThanOrEqual(2);
        expect(lesson.sections.every((section) => section.heading.trim() && section.body.trim())).toBe(true);
      }
    }
  });
});
