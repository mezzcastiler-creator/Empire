// The live coach's voice pipeline, as one plain status the screen can show:
// Listening → Speech heard → Question found → Answering → Answer ready.
// Worked out from state the live screen already has; it never starts or stops anything.

import type { MicState } from "./speech";

export const PIPELINE_STEPS = ["Listening", "Speech heard", "Question found", "Answering", "Answer ready"] as const;

export type PipelineStep = 0 | 1 | 2 | 3 | 4;

export interface PipelineItem {
  status: "loading" | "done" | "error";
  hasAnswer: boolean;
  enhancing?: boolean;
  retrying?: boolean;
  localDraft?: boolean;
  illustrative?: boolean;
}

export interface PipelineView {
  step: PipelineStep;
  /** Short status for the current step. */
  label: string;
  /** One more honest detail, such as whether the shown answer was made on this device. */
  detail?: string;
}

/**
 * Where the coach is right now. Returns null when it isn't listening and has no answer in progress
 * (the screen shows the start button or a microphone message instead).
 * An answer still being written wins over new speech, so the status doesn't flicker while a draft is on its way.
 */
export function pipelineView(mic: MicState, interim: string, latest: PipelineItem | undefined, aiAnswers: boolean): PipelineView | null {
  const listening = mic === "listening";
  if (latest && latest.status === "loading" && !latest.hasAnswer) {
    return { step: 3, label: aiAnswers ? "Writing the answer…" : "Writing the answer on this device…" };
  }
  if (latest && latest.hasAnswer && (latest.enhancing || latest.retrying)) {
    return { step: 3, label: latest.retrying ? "Trying the AI again…" : "AI is improving the answer…", detail: "The quick answer from your resume is already shown." };
  }
  if (!listening) {
    if (mic === "reconnecting") return { step: 0, label: "Reconnecting the microphone…" };
    return null;
  }
  if (interim.trim()) return { step: 1, label: "Hearing speech…" };
  if (latest && latest.status === "done" && latest.hasAnswer) {
    const made = latest.illustrative ? "Sample answer" : latest.localDraft ? "Made on this device, not AI" : "AI answer from your resume";
    return { step: 4, label: "Listening for the next question.", detail: made };
  }
  if (latest && latest.status === "error") return { step: 0, label: "Couldn't write that answer. Listening again." };
  return { step: 0, label: "Waiting for the interviewer's question…" };
}
