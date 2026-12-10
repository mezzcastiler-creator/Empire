import { useState } from "react";
import { speechProvider } from "../live/speech";
import { Icon } from "./ui";

/** Separate, explicit notice for voice processing. Shown before the microphone can be started. */
export function VoiceConsent({ onAccept, onCancel, aiAnswers = false }: { onAccept: () => void; onCancel?: () => void; aiAnswers?: boolean }) {
  const p = speechProvider();
  const [ok, setOk] = useState(false);
  return (
    <section className="card fade-in" aria-labelledby="voice-consent-title" style={{ marginTop: 18 }}>
      <h3 id="voice-consent-title" style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <Icon name="mic" /> Before you turn on the microphone
      </h3>
      <p className="muted" style={{ margin: "4px 0 14px" }}>
        Allowing the microphone in your browser isn't the same as understanding what happens to the audio. Here is exactly what happens.
      </p>
      <dl className="consent-list">
        <dt>What audio is processed</dt>
        <dd>Everything this device's microphone picks up while the red Listening dot shows: the interviewer on speaker, your own voice, and anyone else nearby.</dd>
        <dt>Who turns it into text</dt>
        <dd>
          Your browser's speech recognition. In {p.browser} that's <b>{p.provider}</b>. InterviewMate's servers never receive audio.
        </dd>
        <dt>Does audio leave your device?</dt>
        <dd>
          {p.leavesDevice === "yes"
            ? "Yes. The browser streams it to that speech service to transcribe it."
            : "Probably. Most browsers send audio to an online service, and this browser doesn't say which."}{" "}
          {aiAnswers ? (
            <>
              Each answer is first made on this device. To improve it, only the <b>text</b> of the question (plus a little preceding text) and your reviewed profile are
              then sent to Google's Gemini API, on the paid Gemini plan this site's owner set up.
            </>
          ) : (
            <>Answers are made on this device from your reviewed profile. Your profile and the question text are not sent to an AI service.</>
          )}
        </dd>
        <dt>What InterviewMate stores</dt>
        <dd>Nothing. No audio, no transcripts, no answers. Everything stays in this page's memory and disappears when you close it.</dd>
        <dt>Your control</dt>
        <dd>
          Tap Stop at any time. While listening, the screen is kept on. If you switch to another app or tab, listening pauses at once; it resumes by itself only if you
          come back within 2 minutes, and never after you tapped Stop or left this screen.
        </dd>
        <dt>Other people</dt>
        <dd>The interviewer's voice will be transcribed. Follow local recording and privacy laws, and the employer's rules on interview assistance.</dd>
      </dl>
      <label className="check" style={{ marginTop: 14 }}>
        <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        <span>I understand how voice is processed and want to use the microphone.</span>
      </label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
        <button className="btn btn-primary" disabled={!ok} onClick={onAccept}>
          Continue
        </button>
        {onCancel && (
          <button className="btn btn-ghost" onClick={onCancel}>
            Not now (type questions instead)
          </button>
        )}
      </div>
    </section>
  );
}
