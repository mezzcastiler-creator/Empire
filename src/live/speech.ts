// Speech-to-text through the browser's Web Speech API, with honest feature detection.
//
// Privacy and platform facts this module respects:
//  - It only starts from a user tap (start()), and the browser asks for microphone permission.
//  - By default it hears only what the device microphone picks up. A website can't read another app's
//    audio unless the person shares it: on a laptop they can share the call's tab or system audio,
//    and that track is then passed to recognition.start(track) where the browser supports it
//    (browsers without that support ignore the track and keep using the microphone).
//  - It stops when the page is hidden (browsers stop recognition there anyway). If the person comes back
//    within RESUME_WINDOW_MS (2 minutes) it resumes by itself and says so; after longer, it waits for a tap.
//  - In Chrome, Web Speech recognition is processed by Google's speech service (audio leaves the device).

import { dedupeFinal } from "./questionDetect";

/** "reconnecting": the speech service dropped (network) and the listener is retrying by itself. */
export type MicState = "idle" | "requesting" | "listening" | "reconnecting" | "paused" | "denied" | "unsupported" | "error";

/** Pluggable audio sources. Only "device-mic" exists today; others are planned. */
export type AudioSourceKind = "device-mic" | "desktop-tab-audio" | "android-playback-capture";

export interface SpeechCallbacks {
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onState: (state: MicState, message?: string) => void;
  /** Fires on any recognised speech, used for pause detection. */
  onActivity?: () => void;
  /** Fires when a shared call-audio track could not be used and the microphone took over. */
  onTrackFallback?: () => void;
}

// Minimal typings for the Web Speech API (not in TypeScript's DOM lib everywhere).
interface RecResultAlt {
  transcript: string;
}
interface RecResult {
  isFinal: boolean;
  0: RecResultAlt;
  length: number;
}
interface RecEvent {
  resultIndex: number;
  results: { length: number; [i: number]: RecResult };
}
interface RecErrorEvent {
  error: string;
  message?: string;
}
export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: RecErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(track?: MediaStreamTrack): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => RecognitionLike;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface Support {
  speech: boolean;
  secure: boolean;
  /** Short explanation when unsupported. */
  reason?: string;
}

export function detectSupport(): Support {
  const secure = typeof window !== "undefined" && window.isSecureContext;
  if (!secure) return { speech: false, secure, reason: "The microphone only works on a secure (https) page." };
  if (!getRecognitionCtor()) {
    return {
      speech: false,
      secure,
      reason:
        "This browser doesn't support live speech recognition. Chrome on Android and desktop Chrome or Edge support it; Firefox and some in-app browsers don't. You can still type or paste questions below.",
    };
  }
  return { speech: true, secure };
}

const ERROR_MESSAGES: Record<string, { state: MicState; message: string }> = {
  "not-allowed": { state: "denied", message: "Microphone access was blocked. Allow it from the browser's site settings (tap the lock icon by the address bar), then tap Start listening again." },
  "service-not-allowed": { state: "denied", message: "This browser doesn't allow speech recognition here. Try Chrome, or type the question instead." },
  "audio-capture": { state: "error", message: "No microphone could be used. It may be busy in another app, such as Zoom during a call on this phone." },
  network: { state: "error", message: "The browser's speech service couldn't be reached. Check your internet connection." },
  "language-not-supported": { state: "error", message: "That recognition language isn't supported here. Choose another language." },
};

/** A recogniser that ends sooner than this without hearing anything counts as a failed start. */
const FAST_FAIL_MS = 3000;
/** Consecutive failed starts allowed before giving up (stops an endless restart loop). */
const MAX_FAST_FAILS = 6;
/** Automatic reconnects after a network error before showing the error. */
const MAX_NETWORK_RETRIES = 3;
/** Coming back to the page within this time resumes listening by itself; after longer it needs a tap. */
export const RESUME_WINDOW_MS = 120_000;

export class SpeechListener {
  private rec: RecognitionLike | null = null;
  private wanted = false;
  private lastFinal = "";
  /** Bumped on every start/stop so callbacks and timers from an older session do nothing. */
  private session = 0;
  private restartTimer: ReturnType<typeof setTimeout> | undefined;
  private spawnedAt = 0;
  private heardSinceSpawn = false;
  private fastFails = 0;
  private networkRetries = 0;
  private track: MediaStreamTrack | null = null;
  /** When the page was hidden while listening (ms), so a quick return can resume by itself. */
  private hiddenAt: number | null = null;
  private onVisibility = () => {
    if (document.visibilityState === "hidden" && this.wanted) {
      this.halt("paused", "Paused while this page is in the background. Listening resumes by itself if you come back within 2 minutes.");
      this.hiddenAt = this.clock();
      document.addEventListener("visibilitychange", this.onReturn);
    }
  };
  private onReturn = () => {
    if (document.visibilityState !== "visible" || this.hiddenAt === null) return;
    const away = this.clock() - this.hiddenAt;
    this.forgetReturn();
    if (away <= RESUME_WINDOW_MS) this.start();
    else this.cb.onState("paused", "Paused because you were away for more than 2 minutes. Tap Resume listening to continue.");
  };
  private forgetReturn() {
    this.hiddenAt = null;
    document.removeEventListener("visibilitychange", this.onReturn);
  }

  constructor(private cb: SpeechCallbacks, private lang = "en-PH", private ctor: RecognitionCtor | null = getRecognitionCtor(), private clock: () => number = () => Date.now()) {}

  get active() {
    return this.wanted;
  }

  setLang(lang: string) {
    this.lang = lang;
    if (this.wanted) this.restartSoon(250); // restart with the new language
  }

  /** Recognise speech from a shared call-audio track instead of the microphone (null = microphone). */
  setTrack(track: MediaStreamTrack | null) {
    if (track === this.track) return;
    this.track = track;
    if (this.wanted) this.restartSoon(250); // restart with the new source
  }

  get usingTrack() {
    return Boolean(this.track && this.track.readyState === "live");
  }

  /** Must be called from a user gesture. Calling it while already listening does nothing. */
  start() {
    if (!this.ctor) {
      this.cb.onState("unsupported", detectSupport().reason);
      return;
    }
    if (this.wanted) return; // no second recogniser for a double tap
    this.forgetReturn();
    this.session++;
    this.wanted = true;
    this.lastFinal = "";
    this.fastFails = 0;
    this.networkRetries = 0;
    document.addEventListener("visibilitychange", this.onVisibility);
    this.cb.onState("requesting");
    this.spawn(this.session);
  }

  stop() {
    this.forgetReturn();
    this.halt("idle");
  }

  /** Stops without calling any callback. Use when the screen unmounts, so nothing runs after exit. */
  dispose() {
    this.forgetReturn();
    this.halt("idle", undefined, true);
  }

  private retire(r: RecognitionLike | null) {
    if (!r) return;
    r.onend = null;
    r.onresult = null;
    r.onerror = null;
    r.onstart = null;
    try {
      r.abort();
    } catch {
      /* already stopped */
    }
  }

  private halt(state: MicState, message?: string, silent = false) {
    this.wanted = false;
    this.session++;
    clearTimeout(this.restartTimer);
    this.restartTimer = undefined;
    document.removeEventListener("visibilitychange", this.onVisibility);
    const r = this.rec;
    this.rec = null;
    this.retire(r);
    if (silent) return;
    this.cb.onInterim("");
    this.cb.onState(state, message);
  }

  /** Replace the current recogniser after a delay. Only one restart can be pending at a time. */
  private restartSoon(delay: number) {
    const r = this.rec;
    this.rec = null;
    this.retire(r);
    clearTimeout(this.restartTimer);
    const gen = this.session;
    this.restartTimer = setTimeout(() => {
      this.restartTimer = undefined;
      this.spawn(gen);
    }, delay);
  }

  private spawn(gen: number) {
    if (!this.ctor || !this.wanted || gen !== this.session || this.rec) return;
    const rec = new this.ctor();
    this.rec = rec;
    this.spawnedAt = Date.now();
    this.heardSinceSpawn = false;
    const track = this.track && this.track.readyState === "live" ? this.track : null;
    const current = () => this.wanted && this.rec === rec && gen === this.session;
    rec.lang = this.lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      if (current()) this.cb.onState("listening");
    };
    rec.onresult = (e) => {
      if (!current()) return;
      this.heardSinceSpawn = true;
      this.fastFails = 0;
      this.networkRetries = 0;
      this.cb.onActivity?.();
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        const text = r[0]?.transcript ?? "";
        if (r.isFinal) {
          const fresh = dedupeFinal(this.lastFinal, text);
          if (fresh) {
            this.lastFinal = text;
            this.cb.onFinal(fresh);
          }
        } else {
          interim += text;
        }
      }
      this.cb.onInterim(interim.trim());
    };
    rec.onerror = (e) => {
      if (!current()) return;
      if (e.error === "no-speech" || e.error === "aborted") return; // onend will restart
      if (track) {
        // Recognition on the shared call audio failed: go back to the microphone and keep listening.
        this.track = null;
        this.cb.onTrackFallback?.();
        return; // onend restarts with the microphone
      }
      if (e.error === "network" && this.networkRetries < MAX_NETWORK_RETRIES) {
        // A short internet drop: reconnect by itself (1 s, 2 s, 4 s) before showing an error.
        this.networkRetries++;
        this.cb.onInterim("");
        this.cb.onState("reconnecting", "The connection to the speech service dropped. Reconnecting…");
        this.restartSoon(1000 * 2 ** (this.networkRetries - 1));
        return;
      }
      const known = ERROR_MESSAGES[e.error];
      this.halt(known?.state ?? "error", known?.message ?? `Speech recognition stopped (${e.error}).`);
    };
    rec.onend = () => {
      if (!current()) return;
      // Mobile browsers end sessions after silence; restart. A recogniser that ends almost at once without
      // hearing anything is a failed start: back off, and give up after several in a row.
      const fast = !this.heardSinceSpawn && Date.now() - this.spawnedAt < FAST_FAIL_MS;
      this.fastFails = fast ? this.fastFails + 1 : 0;
      if (this.fastFails > MAX_FAST_FAILS) {
        this.halt("error", "Speech recognition keeps stopping on this device. Tap Start listening to try again, or type the question.");
        return;
      }
      this.lastFinal = ""; // a new recogniser session never re-sends the old one's text
      this.restartSoon(this.fastFails <= 2 ? 250 : Math.min(2000, 250 * 2 ** (this.fastFails - 2)));
    };

    try {
      if (track) rec.start(track);
      else rec.start();
    } catch {
      if (track) {
        // The browser refused the shared track: fall back to the microphone.
        this.track = null;
        try {
          rec.start();
          return;
        } catch {
          /* fall through */
        }
      }
      this.halt("error", "Speech recognition couldn't start. Please try again.");
    }
  }
}

export const RECOGNITION_LANGS = [
  { code: "en-US", label: "English (US)" },
  { code: "en-PH", label: "English (Philippines)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "fil-PH", label: "Filipino" },
];

export interface SpeechProviderInfo {
  browser: string;
  provider: string;
  /** Whether audio is sent off the device for recognition. */
  leavesDevice: "yes" | "unknown";
}

/** Best-effort description of who processes speech in this browser. Honest about uncertainty. */
export function speechProvider(): SpeechProviderInfo {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }) : null;
  const ua = nav?.userAgent ?? "";
  const brands = (nav?.userAgentData?.brands ?? []).map((b) => b.brand).join(" ");
  if (/SamsungBrowser/i.test(ua)) return { browser: "Samsung Internet", provider: "the speech service built into Samsung Internet (provider not published)", leavesDevice: "unknown" };
  if (/Edg\//.test(ua) || /Microsoft Edge/.test(brands)) return { browser: "Microsoft Edge", provider: "Microsoft's online speech service", leavesDevice: "yes" };
  if (/OPR\//.test(ua) || /Opera/.test(brands)) return { browser: "Opera", provider: "your browser's speech service (provider not published)", leavesDevice: "unknown" };
  if (/Google Chrome/.test(brands) || (/Chrome\//.test(ua) && !/Chromium/.test(brands))) return { browser: "Google Chrome", provider: "Google's online speech service", leavesDevice: "yes" };
  return { browser: "this browser", provider: "your browser's speech service (provider unknown)", leavesDevice: "unknown" };
}
