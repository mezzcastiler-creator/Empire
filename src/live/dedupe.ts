// Prevents duplicate AI requests for the same question (recogniser repeats, double taps, re-detections).

const FILLERS = /\b(um+|uh+|so|okay|ok|alright|well|like|you know|just|now)\b/g;

export function questionKey(q: string): string {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(FILLERS, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Two questions are "the same" if one contains the other or they share almost all words. */
export function sameQuestion(a: string, b: string): boolean {
  const ka = questionKey(a);
  const kb = questionKey(b);
  if (!ka || !kb) return false;
  if (ka === kb || ka.includes(kb) || kb.includes(ka)) return Math.min(ka.length, kb.length) / Math.max(ka.length, kb.length) > 0.6;
  const wa = new Set(ka.split(" "));
  const wb = new Set(kb.split(" "));
  const inter = [...wa].filter((w) => wb.has(w)).length;
  return inter / Math.max(wa.size, wb.size) >= 0.85;
}

export class RequestDeduper {
  private recent: { q: string; at: number; id: string }[] = [];
  constructor(private windowMs = 45000) {}

  /** Returns the id of an earlier matching request still inside the window, or null. */
  find(q: string, now = Date.now()): string | null {
    this.recent = this.recent.filter((r) => now - r.at < this.windowMs);
    return this.recent.find((r) => sameQuestion(r.q, q))?.id ?? null;
  }

  add(q: string, id: string, now = Date.now()) {
    this.recent.push({ q, at: now, id });
  }

  forget(id: string) {
    this.recent = this.recent.filter((r) => r.id !== id);
  }

  clear() {
    this.recent = [];
  }
}
