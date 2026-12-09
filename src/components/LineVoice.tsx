import { useEffect, useRef, useState } from "react";
import { speak, stopSpeaking, ttsSupported } from "../live/tts";
import { MY_VOICE_MAX_SECONDS, deleteMine, getMine, myVoiceSupported, onMyVoiceChange, recordLine, type Recording } from "../live/myVoice";
import { Icon } from "./ui";

// Play / record controls for one answer line. Play uses the person's own recording when they
// made one ("My voice"), otherwise a natural voice clip (or the browser's voice). Recordings
// stay on this device.

/** Whether the person has recorded this line. Undefined while checking. */
export function useMine(text: string): boolean | undefined {
  const [mine, setMine] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const check = () => { getMine(text).then((blob) => { if (live) setMine(Boolean(blob)); }); };
    check();
    const off = onMyVoiceChange(check);
    return () => { live = false; off(); };
  }, [text]);
  return mine;
}

const micMessage = (err: unknown) => {
  const name = (err as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "The microphone is blocked. Allow it in your browser settings (or open the full site, not a preview), then try again.";
  }
  if (name === "NotFoundError") return "No microphone was found on this device.";
  return "Recording didn't start. Check your microphone and try again.";
};

export function LineVoice({ text, index, slow = true, fill = false }: { text: string; index: number; slow?: boolean; fill?: boolean }) {
  const mine = useMine(text);
  const [playing, setPlaying] = useState<"mine" | "coach" | null>(null);
  const [rec, setRec] = useState<Recording | null>(null);
  const [secs, setSecs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const tick = useRef<number | undefined>(undefined);
  const canSpeak = ttsSupported();
  const canRecord = myVoiceSupported();
  const n = index + 1;

  // Leaving the screen mid-recording throws the recording away.
  const live = useRef<Recording | null>(null);
  live.current = rec;
  useEffect(() => () => { window.clearInterval(tick.current); live.current?.cancel(); }, []);

  const play = (which: "mine" | "coach") => {
    if (playing === which) { stopSpeaking(); setPlaying(null); return; }
    setError(null);
    setPlaying(which);
    speak(text, { rate: slow ? 0.85 : 0.95, mine: which === "mine", onEnd: () => setPlaying((p) => (p === which ? null : p)) });
  };

  const start = async () => {
    setError(null);
    stopSpeaking();
    setPlaying(null);
    try {
      const r = await recordLine(text, () => { window.clearInterval(tick.current); setRec(null); });
      setSecs(0);
      window.clearInterval(tick.current);
      tick.current = window.setInterval(() => setSecs((s) => s + 1), 1000);
      setRec(r);
    } catch (err) {
      setError(micMessage(err));
    }
  };

  const stop = async () => {
    window.clearInterval(tick.current);
    const r = rec;
    setRec(null);
    try { await r?.stop(); } catch { setError("The recording couldn't be saved on this device. Please try again."); }
  };

  return (
    <div className="lv">
      <div className="lv-row">
        {(canSpeak || mine) && (
          <button
            className={`lv-btn lv-play${playing === (mine ? "mine" : "coach") ? " is-on" : ""}${mine ? " is-mine" : ""}`}
            onClick={() => play(mine ? "mine" : "coach")}
            disabled={Boolean(rec)}
            aria-label={playing ? `Stop line ${n}` : mine ? `Play line ${n} in your voice` : `Listen to line ${n}`}
          >
            <Icon name={playing === (mine ? "mine" : "coach") ? "stop" : "play"} size={13} />
            <span>{mine ? "My voice" : "Listen"}</span>
          </button>
        )}
        {mine && canSpeak && (
          <button className={`lv-btn lv-ghost${playing === "coach" ? " is-on" : ""}`} onClick={() => play("coach")} disabled={Boolean(rec)} aria-label={playing === "coach" ? `Stop line ${n}` : `Hear line ${n} in the coach's voice`}>
            <Icon name={playing === "coach" ? "stop" : "volume"} size={13} /><span>Coach</span>
          </button>
        )}
        {canRecord && (rec ? (
          <button className="lv-btn lv-rec is-on" onClick={stop} aria-label={`Stop recording line ${n}`}>
            <span className="lv-dot" aria-hidden="true" /><span>Stop {`0:${String(secs).padStart(2, "0")}`}</span>
          </button>
        ) : (
          <button className={`lv-btn lv-rec${fill && !mine ? " is-suggested" : ""}`} onClick={start} aria-label={mine ? `Record line ${n} again` : `Record line ${n} in your voice`}>
            <Icon name={mine ? "refresh" : "mic"} size={13} /><span>{mine ? "Redo" : "Record"}</span>
          </button>
        ))}
        {mine && !rec && (
          <button className="lv-btn lv-icon" onClick={() => { stopSpeaking(); void deleteMine(text); }} aria-label={`Delete my recording of line ${n}`}>
            <Icon name="trash" size={13} />
          </button>
        )}
      </div>
      {rec && <p className="lv-note" role="status">Recording… say the line{fill ? " with your real details" : ""}, then tap Stop. It stops by itself after {MY_VOICE_MAX_SECONDS} seconds.</p>}
      {error && <p className="lv-note is-error" role="alert">{error}</p>}
    </div>
  );
}
