// "Who is speaking?" by audio channel, not by voice.
//
// On a laptop, the person can share the call's audio (a Google Meet / Zoom / Teams browser tab, or
// "system audio" for the Zoom app on Windows). That audio contains only the other people on the call.
// Their own microphone carries their own voice. Comparing the loudness of the two channels tells us
// who is talking right now: call audio active → interviewer; only the microphone active → you.
//
// What this is not: voice recognition or diarization. It never identifies a person, and it does not
// work for two people on the same channel (for example a panel interview: all interviewers count as
// "interviewer", which is what we want). Audio is analysed in the browser and never recorded or sent.

export type Speaker = "interviewer" | "you" | "silent";

export interface Levels {
  call: number;
  mic: number;
  speaker: Speaker;
  callLinked: boolean;
  micLinked: boolean;
}

export interface ChannelState {
  noise: number;
  lastActive: number;
}

const MIN_ON = { call: 0.01, mic: 0.014 };
const HOLD_MS = { interviewer: 550, you: 400 };

/** Updates a channel's noise floor and reports whether it is active (someone speaking on it). */
export function channelActive(rms: number, st: ChannelState, now: number, minOn: number): boolean {
  if (st.noise === 0) st.noise = Math.max(rms, 0.002);
  // The floor follows quiet levels quickly and loud levels very slowly, so speech doesn't raise it.
  if (rms < st.noise * 2) st.noise = st.noise * 0.96 + rms * 0.04;
  else st.noise = st.noise * 0.9995 + rms * 0.0005;
  const on = rms > Math.max(minOn, st.noise * 3.2);
  if (on) st.lastActive = now;
  return on;
}

/**
 * The decision rule. Call audio wins: if the interviewer's channel is active (or was a moment ago),
 * it is the interviewer, even if the microphone also hears them through the speakers.
 */
export function classifySpeaker(now: number, call: ChannelState, mic: ChannelState, callLinked: boolean): Speaker {
  if (callLinked && now - call.lastActive <= HOLD_MS.interviewer) return "interviewer";
  if (now - mic.lastActive <= HOLD_MS.you) return callLinked ? "you" : "silent";
  return "silent";
}

/** Majority speaker across a time window, ignoring silence. "silent" if nobody spoke. */
export function majority(samples: { t: number; s: Speaker }[], from: number, to: number): Speaker {
  let i = 0;
  let y = 0;
  for (const sample of samples) {
    if (sample.t < from || sample.t > to) continue;
    if (sample.s === "interviewer") i++;
    else if (sample.s === "you") y++;
  }
  if (!i && !y) return "silent";
  return i >= y ? "interviewer" : "you";
}

export function canShareCallAudio(): boolean {
  if (typeof navigator === "undefined" || !navigator.mediaDevices) return false;
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  return typeof navigator.mediaDevices.getDisplayMedia === "function" && !mobile;
}

export type LinkError = "cancelled" | "no-audio" | "unsupported" | "mic-blocked" | "failed";

export class SpeakerSense {
  private ctx: AudioContext | null = null;
  private callStream: MediaStream | null = null;
  private micStream: MediaStream | null = null;
  private callAn: AnalyserNode | null = null;
  private micAn: AnalyserNode | null = null;
  private buf = new Float32Array(1024);
  private timer: number | undefined;
  private callSt: ChannelState = { noise: 0, lastActive: -1e9 };
  private micSt: ChannelState = { noise: 0, lastActive: -1e9 };
  private history: { t: number; s: Speaker }[] = [];
  private subs = new Set<(levels: Levels) => void>();
  latest: Levels = { call: 0, mic: 0, speaker: "silent", callLinked: false, micLinked: false };
  /** Called when sharing ends (the person pressed "Stop sharing" in the browser, or unlinked). */
  onEnded?: () => void;

  /** Listen to live levels (about 14 times a second). Returns an unsubscribe function. */
  subscribe(fn: (levels: Levels) => void): () => void {
    this.subs.add(fn);
    fn(this.latest);
    return () => { this.subs.delete(fn); };
  }

  private onLevels(levels: Levels) {
    this.latest = levels;
    this.subs.forEach((fn) => fn(levels));
  }

  get callTrack(): MediaStreamTrack | null {
    const track = this.callStream?.getAudioTracks()[0];
    return track && track.readyState === "live" ? track : null;
  }

  get linked(): boolean {
    return Boolean(this.callTrack);
  }

  /** Must be called from a user gesture. Opens the browser's share picker. */
  async linkCall(): Promise<void> {
    if (!canShareCallAudio()) throw new Error("unsupported" satisfies LinkError);
    let stream: MediaStream;
    try {
      const options = {
        video: true,
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        systemAudio: "include",
        selfBrowserSurface: "exclude",
        surfaceSwitching: "include",
      } as DisplayMediaStreamOptions;
      stream = await navigator.mediaDevices.getDisplayMedia(options);
    } catch (err) {
      const name = (err as DOMException)?.name;
      throw new Error((name === "NotAllowedError" || name === "AbortError" ? "cancelled" : "failed") satisfies LinkError);
    }
    const audio = stream.getAudioTracks()[0];
    if (!audio) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error("no-audio" satisfies LinkError);
    }
    // Keep the picture track alive (some browsers end the audio with it) but stop using it.
    stream.getVideoTracks().forEach((t) => { t.enabled = false; });
    this.callStream = stream;
    stream.getTracks().forEach((t) => t.addEventListener("ended", () => this.unlinkCall()));
    this.ensureContext();
    this.callAn = this.analyse(stream);
    if (!this.micStream) {
      try {
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        this.micAn = this.analyse(this.micStream);
      } catch {
        // The call channel still works on its own; "you" is then inferred as "not the interviewer".
      }
    }
    this.loop();
  }

  unlinkCall() {
    const had = Boolean(this.callStream);
    this.callStream?.getTracks().forEach((t) => t.stop());
    this.callStream = null;
    this.callAn = null;
    this.micStream?.getTracks().forEach((t) => t.stop());
    this.micStream = null;
    this.micAn = null;
    window.clearInterval(this.timer);
    this.timer = undefined;
    this.onLevels({ call: 0, mic: 0, speaker: "silent", callLinked: false, micLinked: false });
    if (had) this.onEnded?.();
  }

  stop() {
    this.unlinkCall();
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  /** Who spoke most between two times (ms since epoch). */
  speakerBetween(from: number, to: number): Speaker {
    return majority(this.history, from, to);
  }

  private ensureContext() {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
  }

  private analyse(stream: MediaStream): AnalyserNode {
    const an = this.ctx!.createAnalyser();
    an.fftSize = 1024;
    // Connected to an analyser only: nothing is played back and nothing is recorded.
    this.ctx!.createMediaStreamSource(stream).connect(an);
    return an;
  }

  private rms(an: AnalyserNode | null): number {
    if (!an) return 0;
    an.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
    return Math.sqrt(sum / this.buf.length);
  }

  private loop() {
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      const now = Date.now();
      const call = this.rms(this.callAn);
      const mic = this.rms(this.micAn);
      if (this.callAn) channelActive(call, this.callSt, now, MIN_ON.call);
      if (this.micAn) channelActive(mic, this.micSt, now, MIN_ON.mic);
      const speaker = classifySpeaker(now, this.callSt, this.micSt, Boolean(this.callAn));
      this.history.push({ t: now, s: speaker });
      if (this.history.length > 900) this.history.splice(0, this.history.length - 900);
      this.onLevels({ call, mic, speaker, callLinked: Boolean(this.callAn), micLinked: Boolean(this.micAn) });
    }, 70);
  }
}
