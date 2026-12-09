// Pro content must never reach the public site. These checks cover the source files the browser
// bundle is built from, and the built files in dist/ when a build exists (npm run verify builds first).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TRACKS as FULL_TRACKS, TOOLKIT as FULL_TOOLKIT } from "../netlify/lib/academy/catalog";
import locked from "../netlify/lib/studio/locked-practice.json";
import { GRAPHIC_DESIGN_GUIDE_FULL } from "../netlify/lib/studio/graphicDesignGuide";
import { LOCKED_MOCK_PROJECTS } from "../netlify/lib/studio/mockProjects";
import { TRACKS as FREE_TRACKS, TOOLKIT as FREE_TOOLKIT } from "../src/academy/catalog";
import { FREE_STUDIO } from "../src/academy/studio-samples";

function files(dir: string, ext: RegExp): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path, ext) : ext.test(name) ? [path] : [];
  });
}

/** Distinctive sentences from every locked item: if any appears in public code, Pro content leaked. */
function lockedSnippets(): { label: string; text: string }[] {
  const out: { label: string; text: string }[] = [];
  const add = (label: string, text: string | undefined) => {
    const clean = (text ?? "").replace(/\s+/g, " ").trim();
    if (clean.length >= 40) out.push({ label, text: clean.slice(0, 60) });
  };
  const freeLessons = new Set(FREE_TRACKS.flatMap((track) => track.lessons.map((lesson) => lesson.id)));
  for (const track of FULL_TRACKS) for (const lesson of track.lessons) {
    if (freeLessons.has(lesson.id)) continue;
    add(`lesson ${lesson.id}`, lesson.sections[0]?.body);
    add(`exercise ${lesson.id}`, lesson.exercise);
  }
  const freeTools = new Set(FREE_TOOLKIT.map((item) => item.id));
  // A free sample lesson is a whole lesson, including its own worked template. When a vault template
  // opens with that same template, it is free by design (reported in docs/QA-REPORT.md), so it is not "locked".
  const insideFreeLessons = new Set(FREE_TRACKS.flatMap((track) => track.lessons.map((lesson) => lesson.template?.content.replace(/\s+/g, " ").trim()).filter(Boolean)));
  for (const item of FULL_TOOLKIT) {
    const opening = item.content.replace(/\s+/g, " ").trim().slice(0, 60);
    if (freeTools.has(item.id) || [...insideFreeLessons].some((text) => text?.includes(opening))) continue;
    add(`template ${item.id}`, item.content);
  }
  for (const scenario of (locked as { scenarios: { title: string; brief: string }[] }).scenarios) add(`scenario ${scenario.title}`, scenario.brief);
  for (const group of (locked as { interviewGroups: { id: string; questions: { why: string }[] }[] }).interviewGroups) {
    for (const question of group.questions) add(`interview ${group.id}`, question.why);
  }
  for (const project of LOCKED_MOCK_PROJECTS) add(`mock ${project.id}`, project.brief);
  const freeParts = new Set(FREE_STUDIO.guides.flatMap((guide) => guide.parts.map((part) => part.n)));
  for (const part of GRAPHIC_DESIGN_GUIDE_FULL.parts) {
    if (freeParts.has(part.n)) continue;
    add(`guide part ${part.n}`, part.body);
    add(`guide part ${part.n} block`, part.block?.text);
  }
  return out;
}

const snippets = lockedSnippets();

describe("Pro content stays on the server", () => {
  it("has a meaningful set of locked items to check", () => {
    expect(snippets.length).toBeGreaterThan(150);
  });

  it("is not present in any browser source file", () => {
    const sources = files("src", /\.(ts|tsx|json|css|html)$/).map((path) => ({ path, text: readFileSync(path, "utf8").replace(/\\n/g, " ").replace(/\s+/g, " ") }));
    const leaks = snippets.filter((snippet) => sources.some((source) => source.text.includes(snippet.text)));
    expect(leaks.map((leak) => leak.label)).toEqual([]);
  });

  it("is never imported by browser code", () => {
    const offenders = files("src", /\.(ts|tsx)$/).filter((path) => /from\s+["'][^"']*netlify\//.test(readFileSync(path, "utf8")));
    expect(offenders).toEqual([]);
  });

  const built = files("dist", /\.(js|html|css|json)$/);
  it.skipIf(built.length === 0)("is not present in the built site (dist/)", () => {
    const text = built.map((path) => readFileSync(path, "utf8")).join("\n").replace(/\\n/g, " ").replace(/\\"/g, '"').replace(/\s+/g, " ");
    const leaks = snippets.filter((snippet) => text.includes(snippet.text));
    expect(leaks.map((leak) => leak.label)).toEqual([]);
  });

  it.skipIf(built.length === 0)("does not ship secret key values in dist/", () => {
    const text = built.map((path) => readFileSync(path, "utf8")).join("\n");
    // Variable names may appear in owner instructions; secret values must not.
    expect(text).not.toMatch(/\b(sk|whsk)_(live|test)_[A-Za-z0-9]{10,}/);
    expect(text).not.toMatch(/\bsb_secret_[A-Za-z0-9_-]{10,}/);
    const jwtRoles = [...text.matchAll(/eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g)].map((match) => {
      try { return JSON.parse(Buffer.from(match[1], "base64url").toString("utf8")).role as string; } catch { return "unreadable"; }
    });
    expect(jwtRoles.filter((role) => role === "service_role")).toEqual([]);
  });
});
