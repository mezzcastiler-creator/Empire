// Honest microphone status for the live screen. "The speech service started" is not proof that the
// microphone works: only recognised speech is. So the screen says "waiting to hear speech" until the
// first words arrive, and explains what to check when nothing is recognised for a while.

import type { MicState } from "./speech";

export type MicHealthLevel = "off" | "starting" | "waiting" | "hearing" | "ready" | "check" | "problem" | "paused" | "blocked" | "unsupported";

export interface MicHealth {
  level: MicHealthLevel;
  /** Short label for the status pill. */
  label: string;
  /** One sentence for the person, when there is something to explain. */
  detail?: string;
  /** What the screen should offer: test the microphone, restart listening. */
  action?: "test" | "restart";
}

export interface MicHealthInput {
  mic: MicState;
  /** When the current listening session started (ms), or null. */
  startedAt: number | null;
  /** When speech was last recognised in this session (ms), or null if never. */
  lastSpeechAt: number | null;
  now: number;
}

/** Nothing recognised this long after starting: ask the person to say something. */
export const FIRST_WORDS_MS = 8_000;
/** Nothing recognised this long after starting: something is wrong. */
export const NO_SPEECH_MS = 20_000;
/** Recognised speech counts as "hearing now" for this long. */
const HEARING_MS = 2_500;
/** A long silence after the microphone had worked. */
const LONG_QUIET_MS = 60_000;

export function micHealth({ mic, startedAt, lastSpeechAt, now }: MicHealthInput): MicHealth {
  switch (mic) {
    case "idle":
      return { level: "off", label: "Microphone off" };
    case "requesting":
      return { level: "starting", label: "Asking for the microphone…", detail: "Allow the microphone when the browser asks." };
    case "reconnecting":
      return { level: "check", label: "Reconnecting…", detail: "The connection to the speech service dropped. It reconnects by itself." };
    case "paused":
      return { level: "paused", label: "Paused" };
    case "denied":
      return { level: "blocked", label: "Microphone blocked", action: "test" };
    case "unsupported":
      return { level: "unsupported", label: "Live listening unavailable" };
    case "error":
      return { level: "problem", label: "Microphone stopped", action: "restart" };
  }
  // Listening: the speech service is running. Whether the microphone works shows only in recognised speech.
  if (lastSpeechAt === null) {
    const waited = startedAt === null ? 0 : now - startedAt;
    if (waited < FIRST_WORDS_MS) return { level: "waiting", label: "Mic on · waiting to hear speech" };
    if (waited < NO_SPEECH_MS) {
      return { level: "check", label: "No speech heard yet", detail: "Say a few words to check the microphone. Recognised words appear in the transcript." };
    }
    return {
      level: "problem",
      label: "No speech recognised",
      detail:
        "Nothing has been recognised for 20 seconds. The microphone may be muted, used by another app (for example Zoom on this phone), or too far from the speaker. Test the microphone, or restart listening.",
      action: "test",
    };
  }
  const quiet = now - lastSpeechAt;
  if (quiet < HEARING_MS) return { level: "hearing", label: "Hearing speech" };
  if (quiet < LONG_QUIET_MS) return { level: "ready", label: "Mic working · waiting for a question" };
  return {
    level: "check",
    label: "Quiet for a while",
    detail: "Nothing recognised for a minute. If someone is talking and no words appear, tap Restart listening.",
    action: "restart",
  };
}
