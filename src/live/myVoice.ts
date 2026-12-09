// "My voice": recordings of the person saying an answer line, kept on this device only
// (IndexedDB). They are never uploaded and never used to imitate or clone anyone's voice: the
// Play button simply plays back what the person recorded. Delete one line, or all of them.

import { lineKey, speechText } from "./voiceKey";

const DB = "im-my-voice";
const STORE = "lines";
const MAX_SECONDS = 25;

interface Saved {
  key: string;
  text: string;
  blob: Blob;
  at: number;
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

/** Subscribe to changes (a line recorded or deleted). Returns the unsubscribe function. */
export function onMyVoiceChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export const myVoiceSupported = () =>
  typeof window !== "undefined" && "indexedDB" in window && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

let dbPromise: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "key" });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { dbPromise = null; reject(req.error); };
    });
  }
  return dbPromise;
}

function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then((d) => new Promise<T>((resolve, reject) => {
    const tx = d.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

export async function getMine(text: string): Promise<Blob | undefined> {
  if (typeof indexedDB === "undefined") return undefined;
  try {
    const row = await run<Saved | undefined>("readonly", (s) => s.get(lineKey(text)) as IDBRequest<Saved | undefined>);
    return row?.blob;
  } catch {
    return undefined;
  }
}

export async function saveMine(text: string, blob: Blob): Promise<void> {
  await run("readwrite", (s) => s.put({ key: lineKey(text), text: speechText(text), blob, at: Date.now() } satisfies Saved));
  notify();
}

export async function deleteMine(text: string): Promise<void> {
  await run("readwrite", (s) => s.delete(lineKey(text)));
  notify();
}

export async function countMine(): Promise<number> {
  if (typeof indexedDB === "undefined") return 0;
  try {
    return await run<number>("readonly", (s) => s.count());
  } catch {
    return 0;
  }
}

export async function clearMine(): Promise<void> {
  await run("readwrite", (s) => s.clear());
  notify();
}

function pickMime(): string | undefined {
  const options = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];
  return options.find((type) => typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(type));
}

export interface Recording {
  /** Stops recording and saves the line. Resolves once it is saved. */
  stop: () => Promise<void>;
  /** Stops without saving. */
  cancel: () => void;
}

/**
 * Starts recording the person saying `text`. Asks for the microphone (the browser shows its own
 * prompt). Stops by itself after MAX_SECONDS. `onAutoStop` runs when that limit stops it.
 */
export async function recordLine(text: string, onAutoStop?: () => void): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  const mime = pickMime();
  const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  let keep = true;
  let settle: () => void = () => undefined;
  let fail: (err: unknown) => void = () => undefined;
  const done = new Promise<void>((resolve, reject) => { settle = resolve; fail = reject; });
  recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    stream.getTracks().forEach((t) => t.stop());
    window.clearTimeout(limit);
    if (!keep || !chunks.length) { settle(); return; }
    saveMine(text, new Blob(chunks, { type: recorder.mimeType || mime || "audio/webm" })).then(settle, fail);
  };
  recorder.start();
  const limit = window.setTimeout(() => { if (recorder.state === "recording") { recorder.stop(); onAutoStop?.(); } }, MAX_SECONDS * 1000);
  return {
    stop: () => { if (recorder.state === "recording") recorder.stop(); return done; },
    cancel: () => { keep = false; if (recorder.state === "recording") recorder.stop(); },
  };
}

export const MY_VOICE_MAX_SECONDS = MAX_SECONDS;
