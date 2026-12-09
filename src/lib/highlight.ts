// Splits an answer into plain text, highlighted (verified) phrases and [placeholders].
// Only phrases that passed resume verification are highlighted, so emphasis always means "backed by your resume".

export interface Segment {
  text: string;
  kind: "plain" | "hl" | "ph";
}

const norm = (s: string) => s.toLowerCase();

export function highlightSegments(answer: string, phrases: string[]): Segment[] {
  const ranges: [number, number][] = [];
  const lower = norm(answer);
  for (const p of phrases) {
    const t = p.trim().replace(/[.,;:!?]+$/, "");
    if (t.length < 6) continue;
    const idx = lower.indexOf(norm(t));
    if (idx >= 0) ranges.push([idx, idx + t.length]);
  }
  for (const m of answer.matchAll(/\[[^\]]{3,160}\]/g)) ranges.push([m.index ?? 0, (m.index ?? 0) + m[0].length]);
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] < last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  const out: Segment[] = [];
  let pos = 0;
  for (const [a, b] of merged) {
    if (a > pos) out.push({ text: answer.slice(pos, a), kind: "plain" });
    const text = answer.slice(a, b);
    out.push({ text, kind: text.startsWith("[") ? "ph" : "hl" });
    pos = b;
  }
  if (pos < answer.length) out.push({ text: answer.slice(pos), kind: "plain" });
  return out;
}
