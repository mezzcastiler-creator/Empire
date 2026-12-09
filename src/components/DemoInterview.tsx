import { useEffect, useRef, useState } from "react";
import type { ExtractResult, Language } from "../../shared/types";
import type { IllustrativeRaw } from "../live/demo";
import { useSuggestions } from "../live/useSuggestions";
import { SuggestionCard } from "./SuggestionCard";
import { Orb, type OrbState } from "./Orb";
import { Icon, Notice } from "./ui";

export interface ScriptedQuestion {
  question: string;
  illustrative?: IllustrativeRaw;
}

interface Props {
  profile: ExtractResult;
  questions: ScriptedQuestion[];
  /** Sample (fictional) profile vs. the user's own. */
  sample: boolean;
  personName: string;
  language: Language;
  onSetup?: () => void;
  onLive: () => void;
  onExit: () => void;
}

const ttsSupported = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";

function speak(text: string) {
  if (!ttsSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = synth.getVoices();
  const v = voices.find((x) => /en[-_](US|GB|AU|PH)/i.test(x.lang) && /female|samantha|google/i.test(x.name)) ?? voices.find((x) => /^en/i.test(x.lang));
  if (v) u.voice = v;
  u.rate = 0.98;
  u.pitch = 1;
  synth.speak(u);
}

export function DemoInterview({ profile, questions, sample, personName, language, onSetup, onLive, onExit }: Props) {
  const [index, setIndex] = useState(-1);
  const [shown, setShown] = useState("");
  const [typing, setTyping] = useState(false);
  const [voice, setVoice] = useState(ttsSupported());
  const { items, ask, regenerate, clear } = useSuggestions(profile, language, sample);
  const timer = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearInterval(timer.current);
      if (ttsSupported()) window.speechSynthesis.cancel();
    },
    [],
  );

  function askQuestion(i: number) {
    const q = questions[i];
    if (!q) return;
    setIndex(i);
    setShown("");
    setTyping(true);
    if (voice) speak(q.question);
    window.clearInterval(timer.current);
    let n = 0;
    // Reveal the words roughly at speaking pace, like a live caption.
    const words = q.question.split(" ");
    timer.current = window.setInterval(() => {
      n++;
      setShown(words.slice(0, n).join(" "));
      if (n >= words.length) {
        window.clearInterval(timer.current);
        setTyping(false);
        ask(q.question, { illustrative: q.illustrative });
      }
    }, 230);
  }

  const done = index >= questions.length - 1 && !typing && items[0]?.status !== "loading";
  const current = questions[index];

  const orbState: OrbState = typing ? "listening" : items[0]?.status === "loading" ? "processing" : items[0]?.status === "done" ? "answering" : "idle";
  const orbLabel = typing ? "Hearing the simulated question…" : items[0]?.status === "loading" ? "Thinking…" : items[0]?.status === "done" ? "Answer ready" : "Ready";

  return (
    <main>
      <header className="step-head demo-head">
        <Orb state={orbState} size="md" />
        <span className="sim-label" aria-live="polite">
          {orbLabel}
        </span>
        <p className="eyebrow" style={{ marginTop: 14 }}>{sample ? "Live Interview Demo" : "Practice interview"}</p>
        <h2>{sample ? <>See the copilot <em>in action.</em></> : <>Practise with a <em>simulated interviewer.</em></>}</h2>
        <p>
          A simulated interviewer asks questions out loud. InterviewMate reads each one and suggests a short answer based on{" "}
          {sample ? "a sample candidate's resume" : "your reviewed profile"}.
        </p>
      </header>

      <Notice>
        <p>
          <b>This is a simulation.</b> The questions are scripted and read aloud by your browser's text-to-speech. No microphone is used here.
        </p>
      </Notice>

      {sample && (
        <details className="card-quiet" style={{ marginBottom: 18 }}>
          <summary style={{ cursor: "pointer", listStyle: "none", display: "flex", alignItems: "center", gap: 10, fontWeight: 700 }}>
            <Icon name="user" /> Sample candidate: {personName} <span className="badge sample">Fictional</span>
          </summary>
          <div style={{ marginTop: 12, fontSize: 15 }}>
            <p className="muted" style={{ margin: "0 0 8px" }}>{profile.candidate.summary}</p>
            <ul className="bullets">
              {profile.candidate.experience.map((e, i) => (
                <li key={i}>
                  {e.role}, {e.organization} ({e.period})
                </li>
              ))}
            </ul>
            <p className="small muted" style={{ margin: "8px 0 0" }}>
              Applying for: {profile.job.title}, {profile.job.company}
            </p>
          </div>
        </details>
      )}

      <section className="stage" aria-label="Simulated interview">
        <div className="stage-top">
          <div className={`avatar ${typing ? "speaking" : ""}`}>J</div>
          <div style={{ flex: 1 }}>
            <strong>Jordan · Interviewer</strong>
            <span>Simulated · {profile.job.company.replace(/ \(fictional\)$/, "")}</span>
          </div>
          {ttsSupported() ? (
            <button className="icon-btn" aria-pressed={voice} aria-label={voice ? "Mute interviewer voice" : "Unmute interviewer voice"} onClick={() => {
              if (voice) window.speechSynthesis.cancel();
              setVoice(!voice);
            }}>
              <Icon name="volume" />
              {!voice && <span className="sr-only">Muted</span>}
            </button>
          ) : (
            <span className="badge">Voice unavailable</span>
          )}
        </div>
        <div className="stage-q" aria-live="polite">
          <p className="label">Interviewer transcript</p>
          {index < 0 ? (
            <p className="muted" style={{ fontFamily: "var(--sans)", fontSize: 16, fontWeight: 500 }}>
              Tap Start to hear the first question.
            </p>
          ) : (
            <p>
              {shown}
              {typing && <span className="caret" />}
            </p>
          )}
        </div>
        <div className="qdots" aria-label={`Question ${Math.max(index + 1, 0)} of ${questions.length}`}>
          {questions.map((_, i) => (
            <i key={i} className={i === index ? "on" : i < index ? "done" : ""} />
          ))}
        </div>
        <div className="stage-controls">
          {index < 0 ? (
            <button className="btn btn-primary btn-block" onClick={() => askQuestion(0)}>
              <Icon name="play" size={16} /> Start the interview
            </button>
          ) : (
            <>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={typing || index >= questions.length - 1} onClick={() => askQuestion(index + 1)}>
                Next question <Icon name="arrow" size={16} />
              </button>
              <button className="btn btn-ghost" disabled={typing} onClick={() => current && voice && speak(current.question)} aria-label="Repeat question">
                <Icon name="refresh" size={16} /> Repeat
              </button>
            </>
          )}
        </div>
      </section>

      <section style={{ marginTop: 20 }} aria-label="Suggested answers">
        {items.map((it, i) => (
          <SuggestionCard key={it.id} item={it} latest={i === 0} hero={i === 0} onRegenerate={(st) => regenerate(it.id, st)} />
        ))}
      </section>

      {done && (
        <section className="card fade-in" style={{ marginTop: 22 }}>
          <h3>{sample ? "That's the copilot." : "Practice complete."}</h3>
          <p className="muted" style={{ marginTop: 4 }}>
            {sample
              ? "In a real interview, Live mode listens through your microphone, detects each question, and suggests an answer from your own resume."
              : "Run it again any time, or switch to Live mode for your real interview."}
          </p>
          <div className="cta-stack" style={{ marginTop: 16 }}>
            {onSetup && (
              <button className="btn btn-primary" onClick={onSetup}>
                Set up my interview
              </button>
            )}
            <button className="btn btn-ghost" onClick={onLive}>
              <Icon name="mic" size={16} /> Try Live mode{sample ? " with this sample" : ""}
            </button>
            <button
              className="btn btn-text"
              onClick={() => {
                clear();
                setIndex(-1);
                setShown("");
              }}
            >
              Restart
            </button>
          </div>
        </section>
      )}

      <div style={{ marginTop: 24 }}>
        <button className="btn btn-text" onClick={onExit}>
          ← Back
        </button>
      </div>
    </main>
  );
}
