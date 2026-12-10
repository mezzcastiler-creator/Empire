import { describe, expect, it } from "vitest";
import { PIPELINE_STEPS, pipelineView } from "../src/live/pipeline";

const done = { status: "done" as const, hasAnswer: true };

describe("voice pipeline status", () => {
  it("has the five steps in order", () => {
    expect(PIPELINE_STEPS).toEqual(["Listening", "Speech heard", "Question found", "Answering", "Answer ready"]);
  });

  it("shows nothing before the coach starts or when the mic is off", () => {
    expect(pipelineView("idle", "", undefined, true)).toBeNull();
    expect(pipelineView("denied", "", undefined, true)).toBeNull();
    expect(pipelineView("paused", "", done, true)).toBeNull();
  });

  it("goes listening → speech heard → answer ready", () => {
    expect(pipelineView("listening", "", undefined, true)?.step).toBe(0);
    expect(pipelineView("listening", "can you tell me", undefined, true)?.step).toBe(1);
    const ready = pipelineView("listening", "", { ...done, localDraft: false }, true);
    expect(ready?.step).toBe(4);
    expect(ready?.detail).toBe("AI answer from your resume");
  });

  it("says when the shown answer was made on the device, not by AI", () => {
    expect(pipelineView("listening", "", { ...done, localDraft: true }, false)?.detail).toBe("Made on this device, not AI");
    expect(pipelineView("listening", "", { ...done, illustrative: true }, false)?.detail).toBe("Sample answer");
  });

  it("keeps 'answering' while the AI improves the quick answer, even when new speech comes in", () => {
    const v = pipelineView("listening", "and also", { ...done, enhancing: true }, true);
    expect(v?.step).toBe(3);
    expect(v?.label).toMatch(/AI is improving/);
    expect(v?.detail).toMatch(/quick answer from your resume is already shown/);
    expect(pipelineView("listening", "", { ...done, enhancing: true, retrying: true }, true)?.label).toMatch(/again/);
    expect(pipelineView("listening", "", { status: "loading", hasAnswer: false }, false)?.label).toMatch(/on this device/);
  });

  it("reports reconnecting and failed answers plainly", () => {
    expect(pipelineView("reconnecting", "", undefined, true)?.label).toMatch(/Reconnecting/);
    expect(pipelineView("listening", "", { status: "error", hasAnswer: false }, true)?.label).toMatch(/Couldn't write/);
  });
});
