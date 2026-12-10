import { useRef, useState } from "react";
import { LIMITS } from "../../shared/types";
import { ExtractError, cleanExtracted, extractResume, type ExtractProgress } from "../lib/extract";
import { Orb } from "./Orb";
import { guessName } from "../lib/redact";
import type { ResumeDraft } from "../state";
import { Field, Icon, Notice } from "./ui";

interface Props {
  resume: ResumeDraft | null;
  onChange: (r: ResumeDraft | null, guessedName?: string) => void;
  onNext: () => void;
  onBack: () => void;
}

export function ResumeStep({ resume, onChange, onNext, onBack }: Props) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ExtractProgress | null>(null);
  const [fileLabel, setFileLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [pasteMode, setPasteMode] = useState(resume?.source === "paste");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    setFileLabel(file.name);
    setProgress({ stage: "read" });
    try {
      const r = await extractResume(file, setProgress);
      onChange({ text: r.text, fileName: r.fileName, source: "file", truncated: r.truncated }, guessName(r.text));
    } catch (err) {
      setError(err instanceof ExtractError ? err.message : "Something went wrong while reading the file. Please try again or paste the text.");
    } finally {
      setBusy(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const length = resume?.text.trim().length ?? 0;
  const tooShort = length > 0 && length < 150;

  return (
    <main className="fade-in">
      <header className="step-head">
        <p className="eyebrow">Step 1 of 4 · Upload resume</p>
        <h1>
          Start with your <em>resume</em>
        </h1>
        <p>It's read directly on your device. The file itself is never uploaded, and nothing is stored.</p>
      </header>

      {busy && progress && (
        <section className="card fade-in" aria-live="polite" aria-label="Reading your resume">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Orb state="processing" size="sm" />
            <div style={{ minWidth: 0 }}>
              <strong style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{fileLabel}</strong>
              <span className="muted small">
                {progress.stage === "read" ? "Opening the file…" : progress.stage === "extract" ? (progress.pages ? `Extracting text · page ${progress.page} of ${progress.pages}` : "Extracting text…") : "Cleaning up the text…"}
              </span>
            </div>
          </div>
          <div className="progress">
            <div className={`progress-bar ${progress.pages ? "" : "indeterminate"}`}>
              <i style={{ width: `${progress.pages && progress.page ? Math.round((progress.page / progress.pages) * 90) : 30}%` }} />
            </div>
            <ul className="progress-steps">
              {(["read", "extract", "clean"] as const).map((st, i) => {
                const order = ["read", "extract", "clean"].indexOf(progress.stage);
                return (
                  <li key={st} className={i < order ? "done" : i === order ? "active" : ""}>
                    <span className="pdot">{i < order ? <Icon name="check" size={12} /> : null}</span>
                    {st === "read" ? "Read file" : st === "extract" ? "Extract text" : "Prepare for review"}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}

      {!pasteMode && !resume && !busy && (
        <label
          className={`drop ${over ? "over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={busy}
          />
          <Orb state="idle" size="sm" />
          <strong>Tap to choose your resume</strong>
          <span className="muted small">or drag a file here · up to 8 MB</span>
          <span className="formats" aria-label="Supported formats">
            <span>PDF</span>
            <span>DOCX</span>
            <span>TXT</span>
          </span>
        </label>
      )}

      {error && <Notice kind="error">{error}</Notice>}

      {resume && resume.source === "file" && (
        <div className="fade-in">
          <div className="filechip">
            <Icon name="file" size={22} />
            <div className="meta">
              <strong>{resume.fileName}</strong>
              <span className="muted small"><span className="badge ok" style={{ marginRight: 6 }}>Extracted</span>{length.toLocaleString()} characters · next: add the job</span>
            </div>
            <button className="icon-btn" aria-label="Remove file" onClick={() => onChange(null)}>
              <Icon name="x" />
            </button>
          </div>
          {resume.truncated && <Notice>Your resume was very long, so only the first {LIMITS.resumeChars.toLocaleString()} characters will be used.</Notice>}
          <details className="disclose" style={{ marginTop: 18 }}>
            <summary>
              Check the extracted text <Icon name="chev" className="chev" />
            </summary>
            <div className="disclose-body">
              <p className="hint" style={{ marginTop: 0 }}>
                PDF layouts sometimes scramble the reading order. Fix anything that looks wrong before continuing to your profile review.
              </p>
              <textarea
                className="textarea tall"
                value={resume.text}
                maxLength={LIMITS.resumeChars}
                onChange={(e) => onChange({ ...resume, text: e.target.value })}
                aria-label="Extracted resume text"
              />
            </div>
          </details>
        </div>
      )}

      {pasteMode && (
        <Field label="Paste your resume text" hint={`${length.toLocaleString()} / ${LIMITS.resumeChars.toLocaleString()} characters`}>
          <textarea
            className="textarea tall"
            placeholder="Paste the full text of your resume here…"
            value={resume?.source === "paste" ? resume.text : ""}
            maxLength={LIMITS.resumeChars}
            onChange={(e) => {
              const text = e.target.value;
              onChange(text ? { text, source: "paste" } : null);
            }}
            onBlur={() => resume?.source === "paste" && onChange({ ...resume, text: cleanExtracted(resume.text) }, guessName(resume.text))}
          />
        </Field>
      )}

      {tooShort && <Notice kind="error">That's too little text to work with. Please include your full resume.</Notice>}

      <div style={{ marginTop: 18 }}>
        <button
          className="btn btn-text"
          onClick={() => {
            setPasteMode(!pasteMode);
            setError(null);
            if (resume) onChange(null);
          }}
        >
          {pasteMode ? "Upload a file instead" : "Paste text instead"}
        </button>
      </div>

      <div className="step-actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-primary" disabled={!resume || length < 150 || busy} onClick={onNext}>
          Continue
        </button>
      </div>
    </main>
  );
}
