// Read-aloud through the browser's built-in speech synthesis (no network call by this app).
// Used for the simulated interviewer and for "hear how to say it" pronunciation help.

export const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

function pickVoice(prefer: "en" | "tl" = "en"): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  if (prefer === "tl") return voices.find((v) => /^(fil|tl)/i.test(v.lang));
  return (
    voices.find((v) => /en[-_](US|GB|AU|PH)/i.test(v.lang) && /female|samantha|google|natural|aria|jenny/i.test(v.name)) ??
    voices.find((v) => /^en/i.test(v.lang))
  );
}

export interface SpeakOptions {
  rate?: number;
  lang?: "en" | "tl";
  onStart?: () => void;
  onEnd?: () => void;
  /** Called with the character index of each spoken word, where the browser reports it. */
  onWord?: (charIndex: number) => void;
}

export function speak(text: string, opts: SpeakOptions = {}): boolean {
  if (!ttsSupported()) return false;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim());
  const voice = pickVoice(opts.lang);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? (opts.lang === "tl" ? "fil-PH" : "en-US");
  u.rate = opts.rate ?? 0.95;
  u.pitch = 1;
  u.onstart = () => opts.onStart?.();
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  u.onboundary = (e) => { if (e.name === "word" || e.name === undefined) opts.onWord?.(e.charIndex); };
  synth.speak(u);
  return true;
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel();
}
