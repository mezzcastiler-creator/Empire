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

  it("reconnects by itself after a network drop, then reports the error if it keeps failing", () => {
    vi.useFakeTimers();
    const { l, states, rec } = setup();
    l.start();
    for (let i = 0; i < 3; i++) {
      rec().onerror?.({ error: "network" });
      expect(states.at(-1)?.[0]).toBe("reconnecting");
      vi.advanceTimersByTime(4100);
      expect(states.at(-1)?.[0]).toBe("listening");
    }
    expect(FakeRec.instances).toHaveLength(4);
    rec().onerror?.({ error: "network" });
    expect(states.at(-1)?.[0]).toBe("error");
    expect(states.at(-1)?.[1]).toMatch(/internet/);
    expect(l.active).toBe(false);
    vi.useRealTimers();
  });

  it("resets the reconnect budget once speech is heard again", () => {
    vi.useFakeTimers();
    const { l, states, rec } = setup();
    l.start();
    for (let round = 0; round < 3; round++) {
      rec().onerror?.({ error: "network" });
      vi.advanceTimersByTime(1100);
      rec().say(`sentence ${round}`);
    }
    rec().onerror?.({ error: "network" });
    expect(states.at(-1)?.[0]).toBe("reconnecting");
    l.stop();
    vi.useRealTimers();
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
    // Each failed start waits a little longer (250 ms … 2 s) so a broken microphone isn't hammered.
    for (let i = 0; i < 8; i++) {
      rec().onend?.();
      vi.advanceTimersByTime(2100);
    }
    expect(states.at(-1)?.[0]).toBe("error");
    expect(states.at(-1)?.[1]).toMatch(/keeps stopping/);
    vi.useRealTimers();
  });

  it("pauses when the page is hidden and resumes by itself on a quick return", () => {
    vi.useFakeTimers();
    const { l, states } = setup();
    l.start();
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(states.at(-1)?.[0]).toBe("paused");
    expect(l.active).toBe(false);
    vi.advanceTimersByTime(30_000);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(l.active).toBe(true);
    expect(states.at(-1)?.[0]).toBe("listening");
    l.stop();
    vi.useRealTimers();
  });

  it("does not resume by itself after a long absence, or after the person stopped", () => {
    vi.useFakeTimers();
    const { l, states } = setup();
    l.start();
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    vi.advanceTimersByTime(125_000);
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(l.active).toBe(false);
    expect(states.at(-1)?.[0]).toBe("paused");
    expect(states.at(-1)?.[1]).toMatch(/more than 2 minutes/);

    // Stopped by the person while away: coming back never turns the microphone on.
    l.start();
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    l.stop();
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(l.active).toBe(false);
    vi.useRealTimers();
  });

  it("keeps restarting through normal silences without giving up", () => {
    vi.useFakeTimers();
    const { l, states, rec } = setup();
    l.start();
    // Android ends a session after a few seconds of silence. Sessions that lived a while are not failures.
    for (let i = 0; i < 12; i++) {
      vi.advanceTimersByTime(5000);
      rec().onend?.();
      vi.advanceTimersByTime(300);
    }
    expect(states.at(-1)?.[0]).toBe("listening");
    expect(l.active).toBe(true);
    l.stop();
    vi.useRealTimers();
  });

  it("never runs two recognisers after a quick stop and start (pending restart is cancelled)", () => {
    vi.useFakeTimers();
    const { l, finals, rec } = setup();
    l.start();
    rec().onend?.(); // browser ended the session: a restart is now pending
    l.stop();
    l.start();
    vi.advanceTimersByTime(3000);
    expect(FakeRec.instances).toHaveLength(2); // the first, then one for the new session; no stray third
    rec().say("Tell me about yourself");
    expect(finals).toEqual(["Tell me about yourself"]);
    l.stop();
    vi.useRealTimers();
  });

  it("ignores a second start() while already listening", () => {
    const { l, states } = setup();
    l.start();
    l.start();
    expect(FakeRec.instances).toHaveLength(1);
    expect(states.map((s) => s[0])).toEqual(["requesting", "listening"]);
    l.stop();
  });

  it("ignores late events from a recogniser that was already replaced", () => {
    vi.useFakeTimers();
    const { l, finals, states } = setup();
    l.start();
    const first = FakeRec.instances[0];
    const lateResult = first.onresult;
    const lateError = first.onerror;
    l.setLang("fil-PH");
    vi.advanceTimersByTime(300);
    expect(FakeRec.instances).toHaveLength(2);
    expect(FakeRec.instances[1].lang).toBe("fil-PH");
    lateResult?.({ resultIndex: 0, results: Object.assign([{ isFinal: true, 0: { transcript: "old text" }, length: 1 }], { length: 1 }) as never });
    lateError?.({ error: "audio-capture" });
    expect(finals).toEqual([]);
    expect(states.at(-1)?.[0]).toBe("listening");
    l.stop();
    vi.useRealTimers();
  });

  it("dispose() stops silently, so nothing runs after the screen closes", () => {
    vi.useFakeTimers();
    const { l, states, rec } = setup();
    l.start();
    rec().onend?.(); // restart pending
    const before = states.length;
    l.dispose();
    vi.advanceTimersByTime(5000);
    expect(states.length).toBe(before);
    expect(FakeRec.instances).toHaveLength(1);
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
