import { useEffect, useMemo, useRef, useState } from "react";
import type { ExtractResult } from "../../shared/types";
import { decodeQuestion, needsFilling } from "../live/intents";
import { RESCUES } from "../live/rescue";
import { speak, stopSpeaking, ttsSupported } from "../live/tts";
import { useTaglish } from "../lib/lang";
import { CopyButton, Icon } from "./ui";
import { LineVoice } from "./LineVoice";

// Live help for people who are not confident in English:
//  - QuestionHelper: what the question means in Tagalog, its type, key words, and three short lines
//    of easy English to say, each with read-aloud.
//  - Teleprompter: the lines in very large text, one at a time, to read from during the call.
//  - RescueTray: polite phrases for when you are stuck, with their Tagalog meaning.

export function QuestionHelper({ question, profile, personName, compact = false }: { question: string; profile: ExtractResult; personName?: string; compact?: boolean }) {
  const decoded = useMemo(() => decodeQuestion(question, profile, personName), [question, profile, personName]);
  const [taglish] = useTaglish();
  const [prompter, setPrompter] = useState(false);
  const hasBlanks = decoded.simple.some(needsFilling);

  useEffect(() => () => stopSpeaking(), []);

  return (
    <section className={`qhelp${compact ? " is-compact" : ""}`} aria-label="Question helper">
      <div className="qhelp-top">
        <span className="qhelp-type"><Icon name="spark" size={13} /> {decoded.type}{taglish && <small lang="tl">{decoded.typeTl}</small>}</span>
      </div>
      <div className="qhelp-meaning">
        <b>What they're asking</b>
        <p>{decoded.meaningEn}</p>
        {taglish && <p className="qhelp-meaning-tl" lang="tl"><span>Sa Tagalog</span>{decoded.meaningTl}</p>}
      </div>
      {taglish && decoded.words.length > 0 && (
        <ul className="qhelp-words" aria-label="Key words in Tagalog">
          {decoded.words.map((w) => <li key={w.en}><b>{w.en}</b> <span lang="tl">{w.tl}</span></li>)}
        </ul>
      )}
      <div className="qhelp-say">
        <div className="qhelp-say-head">
          <b>Say this in simple English</b>
          <span className="qhelp-say-actions">
            <button className="btn btn-ghost btn-sm" onClick={() => setPrompter(true)}><Icon name="grid" size={14} /> Big text</button>
            <CopyButton text={decoded.simple.join(" ")} label="Copy" />
          </span>
        </div>
        <p className="qhelp-mine"><Icon name="mic" size={13} /><span>Tap <b>Record</b> to save a line in your own voice. After that, the play button uses your voice. Recordings stay on this device and are never uploaded.</span></p>
        <ol className="qhelp-lines">
          {decoded.simple.map((line, i) => (
            <li key={line} className={needsFilling(line) ? "has-blank" : ""}>
              <span className="qhelp-line">{line}</span>
              <LineVoice text={line} index={i} fill={needsFilling(line)} />
            </li>
          ))}
        </ol>
        {hasBlanks && <p className="qhelp-fill">Words in [brackets] are for your real details. Say the line with your details, then record it.{taglish && <span lang="tl"> Palitan ng totoong detalye mo, saka i-record.</span>}</p>}
        {decoded.tipEn && <p className="qhelp-tip"><Icon name="info" size={13} /><span>{decoded.tipEn}{taglish && decoded.tip && <span className="qhelp-tip-tl" lang="tl">{decoded.tip}</span>}</span></p>}
      </div>
      {prompter && <Teleprompter title={question} lines={decoded.simple} meaning={decoded.meaningEn} meaningTl={taglish ? decoded.meaningTl : undefined} onClose={() => setPrompter(false)} />}
    </section>
  );
}

export function Teleprompter({ title, lines, meaning, meaningTl, onClose }: { title: string; lines: string[]; meaning?: string; meaningTl?: string; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const [slow, setSlow] = useState(true);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const canSpeak = ttsSupported();

  // Runs once per open: a parent that re-renders (live transcripts) must not steal focus or cut the voice.
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
      if (e.key === "ArrowDown" || e.key === "ArrowRight") setAt((a) => Math.min(lines.length - 1, a + 1));
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") setAt((a) => Math.max(0, a - 1));
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; stopSpeaking(); };
  }, [lines.length]);

  return (
    <div className="prompter" role="dialog" aria-modal="true" aria-label="Big text answer">
      <div className="prompter-top">
        <p className="prompter-q">“{title}”</p>
        <button ref={closeRef} className="prompter-x" onClick={onClose} aria-label="Close big text"><Icon name="x" size={20} /></button>
      </div>
      {meaning && <p className="prompter-meaning">{meaning}</p>}
      {meaningTl && <p className="prompter-tl" lang="tl">{meaningTl}</p>}
      <ol className="prompter-lines">
        {lines.map((line, i) => (
          <li key={line} className={i === at ? "is-on" : i < at ? "is-done" : ""}>
            <button onClick={() => { setAt(i); if (canSpeak) speak(line, { rate: slow ? 0.8 : 0.95 }); }}>{line}</button>
          </li>
        ))}
      </ol>
      <div className="prompter-bar">
        <button className="btn btn-ghost" onClick={() => setAt((a) => Math.max(0, a - 1))} disabled={at === 0}><Icon name="back" size={16} /> Back</button>
        {canSpeak && <button className="btn btn-ghost" onClick={() => speak(lines[at], { rate: slow ? 0.8 : 0.95 })}><Icon name="volume" size={16} /> Hear it</button>}
        {canSpeak && <button className="btn btn-text btn-sm" aria-pressed={slow} onClick={() => setSlow(!slow)}>{slow ? "Slow voice" : "Normal voice"}</button>}
        <button className="btn btn-primary" onClick={() => (at < lines.length - 1 ? setAt(at + 1) : onClose())}>{at < lines.length - 1 ? <>Next line <Icon name="arrow" size={16} /></> : "Done"}</button>
      </div>
      <p className="prompter-hint">Read one line, pause, then tap Next. Speak slowly.</p>
    </div>
  );
}

export function RescueTray({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [shown, setShown] = useState<string | null>(null);
  const [taglish] = useTaglish();
  const current = RESCUES.find((r) => r.id === shown);
  return (
    <section className={`rescue${open ? " is-open" : ""}`} aria-label="Phrases for when you are stuck">
      <button className="rescue-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="rescue-ic" aria-hidden="true"><Icon name="info" size={16} /></span>
        <span><b>Stuck? Say this</b><small>{taglish ? "Mga linyang magagamit kapag nalito ka" : "Polite lines for hard moments"}</small></span>
        <Icon name="chev" size={18} className="rescue-chev" />
      </button>
      {open && (
        <div className="rescue-body">
          {current && (
            <div className="rescue-now" aria-live="polite">
              <p className="rescue-big">{current.en}</p>
              {taglish && <p className="rescue-tl" lang="tl">{current.tl}</p>}
              <div className="rescue-now-actions">
                <LineVoice text={current.en} index={0} fill={needsFilling(current.en)} />
                <CopyButton text={current.en} label="Copy" />
              </div>
            </div>
          )}
          <ul className="rescue-list">
            {RESCUES.map((r) => (
              <li key={r.id}>
                <button className={shown === r.id ? "is-on" : ""} onClick={() => setShown(r.id)}>
                  <small>{r.when}</small>
                  <span>{r.en}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
