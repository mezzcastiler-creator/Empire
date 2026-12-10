// Read-aloud for the practice interviewer and for "hear how to say it" help. In order:
//  1. "My voice": the person's own recording of that line, if they made one (answer lines only).
//  2. A natural voice clip made offline with the open-source Kokoro voice model (Apache-2.0) for
//     every fixed question and answer line (public/voice/). No AI service is called at runtime.
//  3. The browser's best built-in voice, for any other text (for example questions built from
//     the person's own job post).
// Nothing is sent anywhere by this module.

import { getMine } from "./myVoice";
import { lineKey, speechText } from "./voiceKey";

export type VoiceRole = "interviewer" | "coach";
export type InterviewerId = "maya" | "jordan";

export const INTERVIEWERS: Record<InterviewerId, { name: string; label: string }> = {
  maya: { name: "Maya", label: "Maya (woman's voice)" },
  jordan: { name: "Jordan", label: "Jordan (man's voice)" },
};

const browserTts = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
const audioOk = () => typeof window !== "undefined" && typeof Audio !== "undefined";

/** True when this browser can read text aloud by any of the three ways. */
export const ttsSupported = () => audioOk() || browserTts();

// ---------- Interviewer choice (kept on this device) ----------
const INTERVIEWER_KEY = "im-interviewer";
export function getInterviewer(): InterviewerId {
  try {
    return localStorage.getItem(INTERVIEWER_KEY) === "jordan" ? "jordan" : "maya";
  } catch {
    return "maya";
  }
}
export function setInterviewer(id: InterviewerId) {
  try {
    localStorage.setItem(INTERVIEWER_KEY, id);
  } catch {
    /* storage unavailable: applies for this visit only */
  }
}

// ---------- Natural voice clips ----------
interface Manifest {
  v: number;
  /** voice id ("maya", "jordan", "coach") -> line key -> [file, seconds] */
  voices: Record<string, Record<string, [string, number]>>;
}
let manifest: Manifest | null = null;
let manifestLoad: Promise<Manifest | null> | null = null;
const base = () => (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";

/** Loads the small list of voice clips. Safe to call often; it loads once. */
export function preloadVoices(): Promise<Manifest | null> {
  if (manifest) return Promise.resolve(manifest);
  if (!manifestLoad) {
    manifestLoad = typeof fetch === "undefined"
      ? Promise.resolve(null)
      : fetch(`${base()}voice/manifest.json`)
          .then((r) => (r.ok ? (r.json() as Promise<Manifest>) : null))
          .then((m) => (manifest = m && m.voices ? m : null))
          .catch(() => null)
          .finally(() => { if (!manifest) manifestLoad = null; });
  }
  return manifestLoad;
}

/** True when a natural clip exists for this text and voice (after preloadVoices). */
export function hasClip(text: string, voice: InterviewerId | "coach"): boolean {
  return Boolean(manifest?.voices[voice]?.[lineKey(text)]);
}

// ---------- Browser voice fallback ----------
function voiceScore(v: SpeechSynthesisVoice): number {
  if (!/^en/i.test(v.lang)) return -100;
  const n = v.name.toLowerCase();
  let s = /^en[-_]?(us|gb|au|ph|ca|ie|nz)/i.test(v.lang) ? 2 : 1;
  if (/natural|neural|online|enhanced|premium|siri/.test(n)) s += 6;
  if (/google/.test(n)) s += 4;
  if (/samantha|aria|jenny|ava|allison|karen|daniel|serena|libby|sonia|guy|emma|michelle/.test(n)) s += 3;
  if (/compact|espeak|robot|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar|wobble|fred|junior|ralph|kathy/.test(n)) s -= 12;
  return s;
}

/** The most natural-sounding English voice this browser has, for long narration. */
export function bestBrowserVoice(): SpeechSynthesisVoice | undefined {
  return browserTts() ? pickVoice("en") : undefined;
}

function pickVoice(prefer: "en" | "tl" = "en"): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  if (prefer === "tl") return voices.find((v) => /^(fil|tl)/i.test(v.lang));
  return voices.filter((v) => voiceScore(v) > -50).sort((a, b) => voiceScore(b) - voiceScore(a))[0];
}

// ---------- Playback ----------
export interface SpeakOptions {
  /** "interviewer" questions or "coach" answer lines. Default "coach". */
  role?: VoiceRole;
  /** Browser-voice speed; clips map it to a gentle slow-down. */
  rate?: number;
  lang?: "en" | "tl";
  /** Play the person's own recording when there is one. Default: true for answer lines. */
  mine?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  /** Called with the character index of each spoken word (estimated for clips). */
  onWord?: (charIndex: number) => void;
  /** Tells which source is playing: "mine", "clip" or "browser". */
  onSource?: (source: "mine" | "clip" | "browser") => void;
}

// A 44-byte silent WAV served from the site itself (the security policy allows media only from the site and from
// recordings made on this device, so a data: URL would be blocked).
const SILENT_PATH = "voice/silent.wav";
let player: HTMLAudioElement | null = null;
let unlocked = false;
let seq = 0;
let endActive: (() => void) | null = null;
let objectUrl: string | null = null;

function audioEl(): HTMLAudioElement {
  if (!player) {
    player = new Audio();
    player.preload = "auto";
  }
  return player;
}

/** Phones only allow sound after a tap: start the shared player inside the tap. */
function unlock() {
  if (unlocked || !audioOk()) return;
  unlocked = true;
  const a = audioEl();
  a.src = `${base()}${SILENT_PATH}`;
  a.play().catch(() => undefined);
}

function stopAll() {
  const end = endActive;
  endActive = null;
  if (player) {
    player.onplaying = player.ontimeupdate = player.onended = player.onerror = null;
    player.pause();
  }
  if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
  if (browserTts()) window.speechSynthesis.cancel();
  end?.();
}

function playUrl(url: string, said: string, opts: SpeakOptions, token: number, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (token !== seq) { resolve(true); return; }
    const a = audioEl();
    let started = false;
    let ended = false;
    const finish = () => {
      if (ended) return;
      ended = true;
      if (endActive === finish) endActive = null;
      opts.onEnd?.();
    };
    a.onplaying = () => {
      if (token !== seq || started) return;
      started = true;
      endActive = finish;
      opts.onStart?.();
      opts.onWord?.(0);
      resolve(true);
    };
    a.ontimeupdate = () => {
      if (token !== seq || !a.duration || !isFinite(a.duration)) return;
      opts.onWord?.(Math.min(said.length - 1, Math.floor((a.currentTime / a.duration) * said.length)));
    };
    a.onended = () => { if (token === seq) finish(); };
    a.onerror = () => {
      if (token !== seq) return;
      if (started) finish();
      else resolve(false);
    };
    a.src = url;
    a.playbackRate = rate;
    try { (a as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true; } catch { /* older browsers */ }
    a.play().catch(() => { if (!started && token === seq) resolve(false); });
  });
}

function speakBrowser(said: string, opts: SpeakOptions, token: number): boolean {
  if (!browserTts() || token !== seq) return false;
  const synth = window.speechSynthesis;
  const u = new SpeechSynthesisUtterance(said);
  const voice = pickVoice(opts.lang);
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? (opts.lang === "tl" ? "fil-PH" : "en-US");
  u.rate = opts.rate ?? 0.95;
  u.pitch = 1;
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    if (endActive === finish) endActive = null;
    opts.onEnd?.();
  };
  endActive = finish;
  u.onstart = () => opts.onStart?.();
  u.onend = finish;
  u.onerror = finish;
  u.onboundary = (e) => { if (e.name === "word" || e.name === undefined) opts.onWord?.(e.charIndex); };
  opts.onSource?.("browser");
  synth.speak(u);
  return true;
}

/**
 * Reads `text` aloud. Returns false when this browser cannot read aloud at all. Calling it again,
 * or stopSpeaking(), stops what is playing (and calls its onEnd).
 */
export function speak(text: string, opts: SpeakOptions = {}): boolean {
  stopAll();
  const token = ++seq;
  const said = speechText(text);
  if (!said || !ttsSupported()) return false;
  if (opts.lang === "tl") return speakBrowser(said, opts, token);
  unlock();
  const role = opts.role ?? "coach";
  const slow = (opts.rate ?? 0.95) < 0.9;
  void (async () => {
    if (opts.mine ?? role === "coach") {
      const blob = await getMine(said);
      if (token !== seq) return;
      if (blob) {
        objectUrl = URL.createObjectURL(blob);
        opts.onSource?.("mine");
        if (await playUrl(objectUrl, said, opts, token, 1)) return;
      }
    }
    const m = await preloadVoices();
    if (token !== seq) return;
    const hit = m?.voices[role === "interviewer" ? getInterviewer() : "coach"]?.[lineKey(said)];
    if (hit && audioOk()) {
      opts.onSource?.("clip");
      if (await playUrl(`${base()}voice/${hit[0]}`, said, opts, token, slow ? 0.85 : 1)) return;
    }
    if (token !== seq) return;
    if (!speakBrowser(said, opts, token)) opts.onEnd?.();
  })();
  return true;
}

export function stopSpeaking() {
  seq++;
  stopAll();
}
