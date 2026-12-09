import { describe, expect, it } from "vitest";
import { TRACKS as FULL_TRACKS, TOOLKIT as FULL_TOOLKIT } from "../netlify/lib/academy/catalog";
import { TRACKS as PREVIEW_TRACKS, TOOLKIT as PREVIEW_TOOLKIT, TOOLKIT_OUTLINE } from "../src/academy/catalog";
import { ACADEMY_COUNTS } from "../src/academy/counts";

describe("Full server-side VA Academy library", () => {
  it("contains all learning paths, lessons, and templates", () => {
    expect(FULL_TRACKS).toHaveLength(34);
    expect(FULL_TRACKS.reduce((sum, track) => sum + track.lessons.length, 0)).toBe(88);
    expect(FULL_TOOLKIT).toHaveLength(31);
  });

  it("keeps the home page headline numbers in step with the full library", () => {
    expect(ACADEMY_COUNTS.paths).toBe(FULL_TRACKS.length);
    expect(ACADEMY_COUNTS.lessons).toBe(FULL_TRACKS.reduce((sum, track) => sum + track.lessons.length, 0));
    expect(ACADEMY_COUNTS.templates).toBe(FULL_TOOLKIT.length);
  });

  it("uses unique identifiers across tracks, lessons, and templates", () => {
    const ids = [
      ...FULL_TRACKS.map((track) => track.id),
      ...FULL_TRACKS.flatMap((track) => track.lessons.map((lesson) => lesson.id)),
      ...FULL_TOOLKIT.map((item) => item.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every paid learning path a beginner starter kit", () => {
    expect(FULL_TRACKS.every((track) => track.starterKit && track.starterKit.tools.length > 0 && track.starterKit.firstProject)).toBe(true);
  });

  it("keeps every knowledge check answer within its option list", () => {
    for (const track of FULL_TRACKS) {
      for (const lesson of track.lessons) {
        expect(lesson.quiz.options.length).toBeGreaterThanOrEqual(2);
        expect(lesson.quiz.answer).toBeGreaterThanOrEqual(0);
        expect(lesson.quiz.answer).toBeLessThan(lesson.quiz.options.length);
      }
    }
  });

  it("includes a goal, exercise, and learning content in every full lesson", () => {
    for (const track of FULL_TRACKS) {
      for (const lesson of track.lessons) {
        expect(lesson.goal.trim().length).toBeGreaterThan(20);
        expect(lesson.exercise.trim().length).toBeGreaterThan(20);
        expect(lesson.sections.length).toBeGreaterThanOrEqual(2);
        expect(lesson.sections.every((section) => section.heading.trim() && section.body.trim())).toBe(true);
      }
    }
  });
});

describe("Public Free Preview boundaries", () => {
  it("exposes only 3 Start Here lessons and one sample lesson per other niche", () => {
    expect(PREVIEW_TRACKS).toHaveLength(34);
    expect(PREVIEW_TRACKS[0].id).toBe("start-here-zero-to-va");
    expect(PREVIEW_TRACKS[0].lessons).toHaveLength(3);
    expect(PREVIEW_TRACKS.slice(1).every((track) => track.lessons.length === 1)).toBe(true);
    expect(PREVIEW_TRACKS.reduce((sum, track) => sum + track.lessons.length, 0)).toBe(36);
  });

  it("shows lesson titles as outlines without shipping locked lesson bodies", () => {
    for (const track of PREVIEW_TRACKS) {
      expect(track.lessonOutline?.length).toBe(track.totalLessons);
      expect(track.lessons.length).toBeLessThanOrEqual(track.lessonOutline?.length ?? 0);
    }
    expect(PREVIEW_TRACKS.slice(1).every((track) => !track.starterKit)).toBe(true);
  });

  it("exposes only three copyable templates while retaining title-only Pro teasers", () => {
    expect(PREVIEW_TOOLKIT).toHaveLength(3);
    expect(TOOLKIT_OUTLINE).toHaveLength(31);
    expect(TOOLKIT_OUTLINE.every((item) => !("content" in item))).toBe(true);
  });
});
