import { useEffect, useState } from "react";

export const KEYS = {
  niche: "interviewmate.tools.niche.v1",
  skills: "interviewmate.tools.skills.v1",
  portfolio: "interviewmate.tools.portfolio.v1",
  applications: "interviewmate.tools.applications.v1",
  notes: "interviewmate.tools.notes.v1",
  bookmarks: "interviewmate.tools.bookmarks.v1",
  planner: "interviewmate.tools.planner.v1",
  sprint: "interviewmate.tools.sprint.v1",
  mock: "interviewmate.tools.mock.v1",
  onboarding: "interviewmate.tools.onboarding.v1",
  roadmap: "interviewmate.tools.roadmap.v1",
  academyProgress: "interviewmate.academy.progress.v1",
} as const;

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(fallback) !== Array.isArray(parsed) || parsed === null || typeof parsed !== typeof fallback) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full storage: keep working in memory */ }
}

/** State that survives a reload, kept only on this device. */
export function useStored<T>(key: string, fallback: T): [T, (next: T | ((current: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readStored(key, fallback));
  useEffect(() => { writeStored(key, value); }, [key, value]);
  return [value, setValue];
}

export interface Bookmark { id: string; kind: "lesson" | "tool" | "term"; title: string; trackId?: string; savedAt: number }

export function toggleBookmark(item: Omit<Bookmark, "savedAt">): boolean {
  const list = readStored<Bookmark[]>(KEYS.bookmarks, []);
  const exists = list.some((entry) => entry.id === item.id);
  writeStored(KEYS.bookmarks, exists ? list.filter((entry) => entry.id !== item.id) : [{ ...item, savedAt: Date.now() }, ...list].slice(0, 200));
  return !exists;
}

export function isBookmarked(id: string): boolean {
  return readStored<Bookmark[]>(KEYS.bookmarks, []).some((entry) => entry.id === id);
}

export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
