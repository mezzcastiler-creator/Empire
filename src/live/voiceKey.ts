// The text that is actually read aloud for a line, and a short key for it. The key names a
// pre-made voice clip (public/voice/) and a "my voice" recording. scripts/voice/generate.py uses
// the same rules, so a clip is found again for exactly the same words.

/** Drops [fill-in prompts] and tidies spaces, so the line reads naturally out loud. */
export function speechText(text: string): string {
  return text
    .replace(/\s*\[[^\]]*\]\s*/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** 32-bit FNV-1a of the UTF-8 bytes of the spoken text, as 8 hex digits. */
export function lineKey(text: string): string {
  const bytes = new TextEncoder().encode(speechText(text));
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
