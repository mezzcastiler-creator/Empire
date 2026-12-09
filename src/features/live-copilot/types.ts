// Extension contracts for future audio sources (desktop tab audio, a native Android app).
// The implemented live copilot lives in src/live/. See ./README.md and docs/PLATFORM-SUPPORT.md.

import type { ExtractResult, Language } from "../../../shared/types";

/** Microphone state must always be visible on screen while not "off". */
export type MicState = "off" | "requesting" | "listening" | "paused" | "denied" | "error";

export interface TranscriptSegment {
  id: string;
  text: string;
  isFinal: boolean;
  startedAt: number;
}

export interface DetectedQuestion {
  id: string;
  /** The interviewer's question, cleaned up from the transcript. */
  question: string;
  confidence: number;
  sourceSegmentIds: string[];
}

export interface SpeakingSuggestion {
  questionId: string;
  /** 2–4 short bullet cues, not a script to read verbatim. */
  cues: string[];
  /** Optional short natural answer the user can review and edit. */
  draft: string;
  /** Facts from the candidate profile that the suggestion relies on, for transparency. */
  groundedOn: string[];
}

/** Server contract for a future /api/copilot-suggest function. */
export interface CopilotSuggestRequest {
  question: string;
  language: Language;
  profile: ExtractResult;
}

/** A transcription provider must be swappable (browser speech API, Gemini audio, etc.). */
export interface TranscriptionProvider {
  readonly name: string;
  start(stream: MediaStream, onSegment: (s: TranscriptSegment) => void): Promise<void>;
  stop(): void;
}
