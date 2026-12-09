// Pure helpers behind the career tools, kept separate so they can be unit-tested.

import { NICHE_QUESTIONS, SCAM_RULES, SKILLS, type ScamRule } from "./data";

/** Adds up answer weights and returns the best-matching track ids, strongest first. */
export function scoreNiches(answers: Record<number, number>): { trackId: string; score: number }[] {
  const scores = new Map<string, number>();
  for (const [questionIndex, optionIndex] of Object.entries(answers)) {
    const option = NICHE_QUESTIONS[Number(questionIndex)]?.options[optionIndex];
    option?.tracks.forEach((trackId, position) => scores.set(trackId, (scores.get(trackId) ?? 0) + (position === 0 ? 3 : 2)));
  }
  return [...scores.entries()].map(([trackId, score]) => ({ trackId, score })).sort((a, b) => b.score - a.score || a.trackId.localeCompare(b.trackId));
}

/** Ratings 1 (new to it) to 4 (confident). Returns the weakest skills first. */
export function skillGaps(ratings: Record<string, number>): { id: string; label: string; track: string; rating: number }[] {
  return SKILLS.map((skill) => ({ id: skill.id, label: skill.label, track: skill.track, rating: ratings[skill.id] ?? 0 }))
    .filter((skill) => skill.rating > 0 && skill.rating <= 2)
    .sort((a, b) => a.rating - b.rating);
}

export function checkJobPost(text: string): ScamRule[] {
  if (!text.trim()) return [];
  return SCAM_RULES.filter((rule) => rule.pattern.test(text));
}

export function fillTemplate(template: string, values: Record<string, string>): string {
  return template.replace(/\{([^}]+)\}/g, (_, field: string) => values[field]?.trim() || `[${field}]`);
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

export function todayIso(now = new Date()): string {
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export interface Application { id: string; role: string; where: string; link: string; applied: string; status: string; followUp: string; notes: string }

export const APPLICATION_STATUSES = ["Saved", "Applied", "Interview", "Offer", "Not selected", "No reply"] as const;

export function followUpsDue(apps: Application[], today: string): Application[] {
  return apps.filter((app) => app.followUp && app.followUp <= today && (app.status === "Applied" || app.status === "Interview"));
}

function csvCell(value: string): string {
  // Neutralise spreadsheet formulas and quote every cell.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function applicationsCsv(apps: Application[]): string {
  const header = ["Role", "Where", "Link", "Applied", "Status", "Follow up", "Notes"];
  const rows = apps.map((app) => [app.role, app.where, app.link, app.applied, app.status, app.followUp, app.notes].map(csvCell).join(","));
  return [header.map(csvCell).join(","), ...rows].join("\n");
}

export interface CaseStudy { id: string; title: string; practice: boolean; niche: string; brief: string; process: string; tools: string; deliverable: string; link: string }

export function caseStudyMarkdown(items: CaseStudy[], name: string): string {
  const lines = [`# ${name.trim() || "My"} VA portfolio`, ""];
  for (const item of items) {
    lines.push(`## ${item.title || "Untitled project"}`);
    lines.push(item.practice ? "_Practice project: fictional business, made for learning._" : "_Client project (shared with permission)._");
    if (item.niche) lines.push(`**Service:** ${item.niche}`);
    if (item.brief) lines.push("", `**The brief:** ${item.brief}`);
    if (item.process) lines.push("", `**What I did:** ${item.process}`);
    if (item.tools) lines.push("", `**Tools:** ${item.tools}`);
    if (item.deliverable) lines.push("", `**What I delivered:** ${item.deliverable}`);
    if (item.link) lines.push("", `**Sample:** ${item.link}`);
    lines.push("");
  }
  return lines.join("\n");
}
