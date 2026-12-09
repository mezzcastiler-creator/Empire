// Friendly feedback on a practice answer: length, pace, filler words, whether it has an example,
// and whether it mentions something from the profile. Simple counting, run in the browser; it is
// coaching, not a score from an AI.

import type { ExtractResult } from "../../shared/types";

export interface AnswerReview {
  words: number;
  seconds: number;
  wpm: number | null;
  fillers: { word: string; count: number }[];
  hasExample: boolean;
  usesProfile: string[];
  tips: { kind: "good" | "fix"; text: string; tl: string }[];
}

const FILLERS = ["um", "uh", "uhm", "ah", "er", "like", "you know", "basically", "actually", "parang", "ano", "kasi", "ganun", "so yeah"];

export function reviewAnswer(text: string, seconds: number, profile?: ExtractResult): AnswerReview {
  const clean = text.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, " ").replace(/\s+/g, " ").trim();
  const words = clean ? clean.split(" ").length : 0;
  const wpm = seconds >= 5 && words ? Math.round((words / seconds) * 60) : null;
  const fillers = FILLERS.map((word) => ({ word, count: (` ${clean} `.match(new RegExp(` ${word} `, "g")) ?? []).length })).filter((f) => f.count > 0);
  const hasExample = /\b(for example|for instance|in my (practice )?project|when i|i (made|created|built|organised|organized|handled|did|finished|completed|helped|managed)|one time|sample)\b/.test(clean);
  const terms = profile
    ? [...profile.candidate.skills, ...profile.candidate.projects].flatMap((s) => s.toLowerCase().split(/[,;/()]| and /)).map((s) => s.trim()).filter((s) => s.length >= 4 && s.length <= 30)
    : [];
  const usesProfile = [...new Set(terms.filter((t) => clean.includes(t)))].slice(0, 4);

  const tips: AnswerReview["tips"] = [];
  if (words === 0) {
    tips.push({ kind: "fix", text: "No answer was captured. Try again, out loud or typed.", tl: "Walang nakuhang sagot. Subukan ulit, sa salita o sa type." });
    return { words, seconds, wpm, fillers, hasExample, usesProfile, tips };
  }
  if (words < 25) tips.push({ kind: "fix", text: "A little short. Add one example of what you did.", tl: "Medyo maikli. Magdagdag ng isang halimbawa ng ginawa mo." });
  else if (words > 170) tips.push({ kind: "fix", text: "A bit long. Try three or four sentences.", tl: "Medyo mahaba. Subukan ang tatlo o apat na pangungusap." });
  else tips.push({ kind: "good", text: "Good length.", tl: "Tama ang haba." });
  if (wpm !== null) {
    if (wpm > 175) tips.push({ kind: "fix", text: "You spoke fast. Slow down and pause between sentences.", tl: "Mabilis ka magsalita. Dahan-dahan at huminto sandali sa bawat pangungusap." });
    else if (wpm < 70) tips.push({ kind: "fix", text: "Quite slow, which is okay. Practise it once more to sound smoother.", tl: "Medyo mabagal, okay lang. Ulitin para mas tuloy-tuloy." });
    else tips.push({ kind: "good", text: "Clear, calm pace.", tl: "Malinaw at kalmado ang bilis mo." });
  }
  const fillerTotal = fillers.reduce((sum, f) => sum + f.count, 0);
  if (fillerTotal >= 3) tips.push({ kind: "fix", text: `Filler words: ${fillers.map((f) => `"${f.word}" ×${f.count}`).join(", ")}. A short pause is better.`, tl: "Maraming 'um' o 'parang'. Mas mabuti ang sandaling tahimik." });
  if (hasExample) tips.push({ kind: "good", text: "You gave an example. Clients love that.", tl: "May halimbawa ka. Gusto iyan ng mga client." });
  else tips.push({ kind: "fix", text: "Add a real example: \"For example, in my practice project, I…\"", tl: "Magbigay ng totoong halimbawa mula sa practice project mo." });
  if (usesProfile.length) tips.push({ kind: "good", text: `You mentioned your real skills: ${usesProfile.join(", ")}.`, tl: "Nabanggit mo ang totoong skills mo." });
  return { words, seconds, wpm, fillers, hasExample, usesProfile, tips };
}
