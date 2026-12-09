import { useEffect, useState } from "react";
import type { Levels, LinkError, SpeakerSense } from "../live/speakerSense";
import { useTaglish } from "../lib/lang";
import { Icon } from "./ui";

// The "Who's speaking?" panel. On a laptop: share the call's audio once, and the coach labels each
// moment as interviewer or you, by audio channel. On a phone: honest instructions instead.

const ERRORS: Record<LinkError, string> = {
  cancelled: "Sharing was cancelled. Tap the button again when you're ready.",
  "no-audio": "No sound was shared. In the share window, choose the call's tab and switch on \"Share tab audio\" (or \"Share system audio\" for the Zoom app on Windows).",
  unsupported: "This browser can't share call audio. Use Chrome or Edge on a laptop or desktop.",
  "mic-blocked": "Your microphone is blocked for this site. Allow it from the lock icon by the address bar.",
  failed: "Sharing didn't start. Try again, or restart the browser.",
};

function Meter({ value, label, active }: { value: number; label: string; active: boolean }) {
  const pct = Math.min(100, Math.round(Math.sqrt(value) * 260));
  return (
    <div className={`spk-meter${active ? " is-on" : ""}`}>
      <span>{label}</span>
      <i aria-hidden="true"><b style={{ transform: `scaleX(${pct / 100})` }} /></i>
    </div>
  );
}

export function CallAudioLink({ supported, sense, error, busy, usingTrack, onLink, onUnlink }: {
  supported: boolean;
  sense: SpeakerSense | null;
  error?: LinkError;
  busy: boolean;
  usingTrack: boolean;
  onLink: () => void;
  onUnlink: () => void;
}) {
  const [taglish] = useTaglish();
  const [levels, setLevels] = useState<Levels>({ call: 0, mic: 0, speaker: "silent", callLinked: false, micLinked: false });
  useEffect(() => (sense ? sense.subscribe(setLevels) : undefined), [sense]);
  const linked = levels.callLinked;
  const who = levels.speaker;

  if (!supported) {
    return (
      <section className="spk spk-phone" aria-label="Who is speaking">
        <div className="spk-head"><span className="spk-ic" aria-hidden="true"><Icon name="users" size={18} /></span><div><b>Who's speaking?</b><small>Best on a laptop</small></div></div>
        <p>On a laptop (Chrome or Edge), you can share the call's audio and InterviewMate will show when the <b>interviewer</b> is talking and when <b>you</b> are. Phones can't share another app's sound with a website.</p>
        <p><b>Using a phone?</b> Join the interview on a laptop or another device with the speaker on, and keep this phone next to it. Questions are still found by their wording.</p>
        {taglish && <p className="spk-tl" lang="tl">Sa phone: ilagay ang interview sa ibang device (naka-speaker), at ilapit ang phone na ito para marinig ang tanong.</p>}
      </section>
    );
  }

  return (
    <section className={`spk${linked ? " is-linked" : ""}`} aria-label="Who is speaking">
      <div className="spk-head">
        <span className="spk-ic" aria-hidden="true"><Icon name="users" size={18} /></span>
        <div><b>Who's speaking?</b><small>{linked ? "Call audio linked" : "Link the call audio for speaker detection"}</small></div>
        {linked && (
          <span className={`spk-now spk-${who}`} aria-live="polite">
            {who === "interviewer" ? "Interviewer speaking" : who === "you" ? "You're speaking" : "Quiet"}
          </span>
        )}
      </div>

      {linked ? (
        <>
          <div className="spk-meters">
            <Meter label="Interviewer (call audio)" value={levels.call} active={who === "interviewer"} />
            <Meter label={levels.micLinked ? "You (microphone)" : "You (microphone not shared)"} value={levels.mic} active={who === "you"} />
          </div>
          <p className="spk-note">
            {usingTrack
              ? "Questions are taken from the call audio, and lines are labelled by who was speaking. Your own answers won't trigger new suggestions."
              : "Lines are labelled by who was speaking, and only the interviewer's questions get suggestions."}
            {" "}It compares the two audio channels; it does not recognise voices.
          </p>
          <button className="btn btn-text btn-sm" onClick={onUnlink}><Icon name="x" size={14} /> Stop sharing call audio</button>
        </>
      ) : (
        <>
          <ol className="spk-steps">
            <li>Open the interview in its own window (Google Meet, Zoom or Teams in the browser), next to this one.</li>
            <li>Tap <b>Link call audio</b>, choose the call's tab, and switch on <b>Share tab audio</b>. For the Zoom app on Windows, choose your screen and switch on <b>Share system audio</b>.</li>
            <li>Tap <b>Start listening</b>. You'll see who is speaking, live.</li>
          </ol>
          {taglish && <p className="spk-tl" lang="tl">Kapag naka-link, alam ng app kung ang interviewer o ikaw ang nagsasalita, kaya ang tanong lang ng interviewer ang sasagutin.</p>}
          <button className="btn btn-primary btn-sm" onClick={onLink} disabled={busy}><Icon name="link" size={15} /> {busy ? "Opening…" : "Link call audio"}</button>
          <p className="spk-fine">Mac: browsers can share a tab's sound but not the Zoom app's, so use Meet or Zoom in a browser tab. Nothing is recorded; the sound is only measured on this device.</p>
        </>
      )}
      {error && <p className="spk-err" role="alert">{ERRORS[error]}</p>}
    </section>
  );
}
