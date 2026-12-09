// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { SpeechListener, detectSupport, type MicState, type RecognitionLike } from "../src/live/speech";

/** Fake recogniser that the test drives directly. */
class FakeRec implements RecognitionLike {
  static instances: FakeRec[] = [];
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;
  onresult: RecognitionLike["onresult"] = null;
  onerror: RecognitionLike["onerror"] = null;
  onend: RecognitionLike["onend"] = null;
  onstart: RecognitionLike["onstart"] = null;
  started = false;
  constructor() {
    FakeRec.instances.push(this);
  }
  start() {
    this.started = true;
    this.onstart?.();
  }
  stop() {
    this.onend?.();
  }
  abort() {}
  say(text: string, isFinal = true) {
    const res = Object.assign([{ isFinal, 0: { transcript: text }, length: 1 }], { length: 1 });
    this.onresult?.({ resultIndex: 0, results: res as never });
  }
}

function setup() {
  FakeRec.instances = [];
  const states: [MicState, string | undefined][] = [];
  const finals: string[] = [];
  const l = new SpeechListener(
    { onInterim: () => {}, onFinal: (t) => finals.push(t), onState: (s, m) => states.push([s, m]) },
    "en-US",
    FakeRec as never,
  );
  return { l, states, finals, rec: () => FakeRec.instances[FakeRec.instances.length - 1] };
}

describe("SpeechListener", () => {
  it("doesn't touch the microphone until start() is called", () => {
    setup();
    expect(FakeRec.instances).toHaveLength(0);
  });

  it("starts, transcribes and stops", () => {
    const { l, states, finals, rec } = setup();
    l.start();
    expect(states.map((s) => s[0])).toEqual(["requesting", "listening"]);
    rec().say("Tell me about yourself");
    expect(finals).toEqual(["Tell me about yourself"]);
    l.stop();
    expect(states.at(-1)?.[0]).toBe("idle");
  });

  it("reports permission denial with guidance", () => {
    const { l, states, rec } = setup();
    l.start();
    rec().onerror?.({ error: "not-allowed" });
    expect(states.at(-1)?.[0]).toBe("denied");
    expect(states.at(-1)?.[1]).toMatch(/site settings/);
  });

  it("explains a busy microphone (e.g. Zoom on the same phone)", () => {
    const { l, states, rec } = setup();
    l.start();
    rec().onerror?.({ error: "audio-capture" });
    expect(states.at(-1)).toEqual(["error", expect.stringMatching(/Zoom/)]);
  });

  it("reports network failures", () => {
    const { l, states, rec } = setup();
    l.start();
    rec().onerror?.({ error: "network" });
    expect(states.at(-1)?.[0]).toBe("error");
  });

  it("ignores no-speech and restarts after the browser ends a session", () => {
    vi.useFakeTimers();
    const { l, states, rec } = setup();
    l.start();
    rec().onerror?.({ error: "no-speech" });
    expect(states.at(-1)?.[0]).toBe("listening");
    rec().onend?.();
    vi.advanceTimersByTime(300);
    expect(FakeRec.instances).toHaveLength(2);
    l.stop();
    vi.useRealTimers();
  });

  it("gives up after repeated instant restarts with no speech", () => {
    vi.useFakeTimers();
    const { l, states, rec } = setup();
    l.start();
    for (let i = 0; i < 8; i++) {
      rec().onend?.();
      vi.advanceTimersByTime(260);
    }
    expect(states.at(-1)?.[0]).toBe("error");
    expect(states.at(-1)?.[1]).toMatch(/keeps stopping/);
    vi.useRealTimers();
  });

  it("pauses when the page is hidden and does not resume by itself", () => {
    vi.useFakeTimers();
    const { l, states } = setup();
    l.start();
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(states.at(-1)?.[0]).toBe("paused");
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(2000);
    expect(states.at(-1)?.[0]).toBe("paused");
    expect(l.active).toBe(false);
    vi.useRealTimers();
  });

  it("dedupes repeated final results", () => {
    const { l, finals, rec } = setup();
    l.start();
    rec().say("tell me about");
    rec().say("tell me about yourself");
    expect(finals).toEqual(["tell me about", "yourself"]);
  });

  it("reports unsupported browsers without crashing", () => {
    const states: MicState[] = [];
    const l = new SpeechListener({ onInterim: () => {}, onFinal: () => {}, onState: (s) => states.push(s) }, "en-US", null);
    l.start();
    expect(states).toEqual(["unsupported"]);
  });

  it("detectSupport explains missing Web Speech", () => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition;
    delete w.webkitSpeechRecognition;
    const s = detectSupport();
    expect(s.speech).toBe(false);
  });
});
