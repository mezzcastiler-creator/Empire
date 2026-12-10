// @vitest-environment happy-dom
// Microphone health and the screen keeper: the live screen never claims the microphone works before
// speech has actually been recognised, and keeps the phone screen awake only while listening.
import { describe, expect, it, vi } from "vitest";
import { FIRST_WORDS_MS, NO_SPEECH_MS, micHealth } from "../src/live/micHealth";
import { ScreenKeeper } from "../src/live/wakeLock";

const T0 = 1_000_000;

describe("microphone health", () => {
  it("does not say the microphone works just because listening started", () => {
    const h = micHealth({ mic: "listening", startedAt: T0, lastSpeechAt: null, now: T0 + 1000 });
    expect(h.level).toBe("waiting");
    expect(h.label).toMatch(/waiting to hear speech/i);
    expect(h.label).not.toMatch(/working/i);
  });

  it("asks for a few words when nothing is heard after a few seconds", () => {
    const h = micHealth({ mic: "listening", startedAt: T0, lastSpeechAt: null, now: T0 + FIRST_WORDS_MS + 1 });
    expect(h.level).toBe("check");
    expect(h.detail).toMatch(/say a few words/i);
  });

  it("explains the likely causes and offers a microphone test after 20 seconds of nothing", () => {
    const h = micHealth({ mic: "listening", startedAt: T0, lastSpeechAt: null, now: T0 + NO_SPEECH_MS + 1 });
    expect(h.level).toBe("problem");
    expect(h.detail).toMatch(/another app/i);
    expect(h.action).toBe("test");
  });

  it("says the microphone works once speech has been recognised", () => {
    expect(micHealth({ mic: "listening", startedAt: T0, lastSpeechAt: T0 + 5000, now: T0 + 6000 }).level).toBe("hearing");
    const later = micHealth({ mic: "listening", startedAt: T0, lastSpeechAt: T0 + 5000, now: T0 + 20_000 });
    expect(later.level).toBe("ready");
    expect(later.label).toMatch(/mic working/i);
  });

  it("offers a restart after a long silence", () => {
    expect(micHealth({ mic: "listening", startedAt: T0, lastSpeechAt: T0, now: T0 + 70_000 }).action).toBe("restart");
  });

  it("never shows a listening state when the microphone is off, blocked or stopped", () => {
    for (const mic of ["idle", "denied", "error", "paused", "unsupported"] as const) {
      expect(micHealth({ mic, startedAt: T0, lastSpeechAt: T0, now: T0 }).label).not.toMatch(/hearing|working|waiting to hear/i);
    }
  });
});

describe("screen keeper", () => {
  function fakeApi() {
    const sentinels: { released: boolean; release: () => Promise<void> }[] = [];
    const api = {
      request: vi.fn(async () => {
        const s = { released: false, release: async () => void (s.released = true) };
        sentinels.push(s);
        return s;
      }),
    };
    return { api, sentinels };
  }

  it("keeps the screen on while listening and lets it sleep after", async () => {
    const { api, sentinels } = fakeApi();
    const k = new ScreenKeeper(api);
    k.keepOn();
    k.keepOn(); // a second call does not ask twice
    await Promise.resolve();
    expect(api.request).toHaveBeenCalledTimes(1);
    k.release();
    expect(sentinels[0].released).toBe(true);
  });

  it("asks again when the person comes back to the page (browsers drop the lock when hidden)", async () => {
    const { api, sentinels } = fakeApi();
    const k = new ScreenKeeper(api);
    k.keepOn();
    await Promise.resolve();
    sentinels[0].released = true;
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    await Promise.resolve();
    expect(api.request).toHaveBeenCalledTimes(2);
    k.release();
  });

  it("does nothing where the browser has no wake lock", () => {
    const k = new ScreenKeeper(undefined);
    expect(k.supported).toBe(false);
    expect(() => {
      k.keepOn();
      k.release();
    }).not.toThrow();
  });
});
