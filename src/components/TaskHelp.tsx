import { useMemo, useState } from "react";
import { TRACKS } from "../academy/catalog";
import type { ToolId } from "../careers/catalog";
import { TASK_EXAMPLES, explainTask, questionsMessage, reviewDraft, type TaskExplanation } from "../careers/taskHelp";
import { CopyButton, Icon } from "./ui";
import "../careers/practice.css";

const trackTitle = (id: string) => TRACKS.find((track) => track.id === id)?.title ?? id;
const MAX_CHARS = 8000;
const ACCEPT = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

export function TaskHelp({ onOpenTrack, onOpenTool }: { onOpenTrack: (trackId: string) => void; onOpenTool: (id: ToolId) => void }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [explained, setExplained] = useState<TaskExplanation | null>(null);

  async function readFile(file: File | undefined) {
    if (!file) return;
    setError("");
    if (/^image\//.test(file.type) || /\.(png|jpe?g|gif|webp|heic)$/i.test(file.name)) {
      setError("Screenshots and photos can't be read here yet. Type out what the screenshot says, or paste the text from the original message.");
      return;
    }
    setBusy(true);
    try {
      const { extractResume } = await import("../lib/extract");
      const result = await extractResume(file);
      setText(result.text.slice(0, MAX_CHARS));
      setFileName(result.fileName);
      setExplained(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That file couldn't be read. Paste the text instead.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="tools-panel">
    <p className="tools-muted">Paste a task from a client, or upload it as a PDF, Word (.docx) or .txt file. You'll get what it means in plain English and Tagalog, the steps, a sample workflow, mistakes to avoid and questions to ask. It runs with simple rules on this device, not AI, and nothing you paste is saved or sent anywhere.</p>
    <p className="tools-warn"><b>About screenshots:</b> this page can't read pictures yet. Type out what the screenshot says. It never looks at your screen by itself; it only reads what you paste or upload here.</p>

    <div className="th-examples" role="group" aria-label="Example tasks">
      <span className="tools-muted">Try an example:</span>
      {TASK_EXAMPLES.map((example) => <button key={example.label} className="btn btn-ghost btn-sm" onClick={() => { setText(example.text); setFileName(""); setExplained(explainTask(example.text)); }}>{example.label}</button>)}
    </div>

    <form className="tools-form" onSubmit={(event) => { event.preventDefault(); setExplained(explainTask(text)); }}>
      <label>The client's task
        <textarea rows={7} value={text} maxLength={MAX_CHARS} onChange={(event) => { setText(event.target.value); setExplained(null); }} placeholder="e.g. Please clean up the attached sheet, remove duplicates and send me an EOD report." />
      </label>
      <div className="tools-row">
        <button className="btn btn-primary" type="submit" disabled={!text.trim() || busy}>Explain this task</button>
        <label className="btn btn-ghost btn-sm th-upload">
          <Icon name="upload" size={14} /> {busy ? "Reading…" : "Upload PDF, DOCX or TXT"}
          <input type="file" accept={ACCEPT} className="sr-only" disabled={busy} onChange={(event) => { void readFile(event.target.files?.[0]); event.target.value = ""; }} />
        </label>
        {text && <button type="button" className="btn btn-text btn-sm" onClick={() => { setText(""); setFileName(""); setExplained(null); setError(""); }}>Clear</button>}
      </div>
      {fileName && <small className="tools-muted">Read from {fileName}. Check the text above before you continue.</small>}
      {error && <p className="tools-warn" role="alert">{error}</p>}
    </form>

    {explained && <TaskResult explained={explained} onOpenTrack={onOpenTrack} onOpenTool={onOpenTool} />}

    <DraftReview />
  </section>;
}

function TaskResult({ explained, onOpenTrack, onOpenTool }: { explained: TaskExplanation; onOpenTrack: (trackId: string) => void; onOpenTool: (id: ToolId) => void }) {
  const [primary] = explained.categories;
  const message = questionsMessage(explained.questions);
  return <div className="th-result" role="region" aria-label="Task explanation">
    {explained.flags.length > 0 && <ul className="tools-flags">{explained.flags.map((flag) => <li key={flag.title} className={flag.level === "high" ? "is-high" : ""}>
      <b>{flag.title}</b><p>{flag.text}</p>
      {flag.title === "Money is mentioned" && <button className="btn btn-ghost btn-sm" onClick={() => onOpenTool("safety")}>Open the Job Safety Center <Icon name="arrow" size={14} /></button>}
    </li>)}</ul>}

    <div className="tools-result">
      <p className="eyebrow">{explained.categories.map((category) => category.label).join(" + ")}</p>
      <h2>What the client wants</h2>
      {explained.categories.map((category) => <div key={category.id} className="th-meaning">
        <p>{category.meaningEn}</p>
        <p lang="tl" className="th-tl"><b>Sa Tagalog:</b> {category.meaningTl}</p>
      </div>)}
    </div>

    {explained.actions.length > 0 && <div className="th-block">
      <h3>What they asked for, as a to-do list</h3>
      <ul className="tools-checklist">{explained.actions.map((action) => <li key={action}><Icon name="check" size={16} />{action}</li>)}</ul>
    </div>}

    {explained.deadlines.length > 0 && <div className="th-block">
      <h3>Timing</h3>
      <ul>{explained.deadlines.map((note) => <li key={note}>{note}</li>)}</ul>
    </div>}

    {explained.terms.length > 0 && <div className="th-block">
      <h3>Words to know</h3>
      <dl className="th-terms">{explained.terms.map((term) => <div key={term.term}><dt>{term.term}</dt><dd>{term.meaning}</dd></div>)}</dl>
    </div>}

    {explained.categories.map((category) => <div key={category.id} className="th-block">
      <h3>Step by step{explained.categories.length > 1 ? `: ${category.label.toLowerCase()}` : ""}</h3>
      <ol className="th-steps">{category.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <p className="th-flow" aria-label="Sample workflow">{category.workflow.map((step, index) => <span key={step}>{index > 0 && <Icon name="chev" size={12} />}{step}</span>)}</p>
      <h4>Common mistakes</h4>
      <ul>{category.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul>
    </div>)}

    <div className="th-block">
      <h3>Ask before you start</h3>
      <ul>{explained.questions.map((question) => <li key={question}>{question}</li>)}</ul>
      <details className="sim-sample">
        <summary>A ready message with these questions</summary>
        <pre>{message}</pre>
        <CopyButton text={message} label="Copy the message" />
      </details>
    </div>

    <div className="tools-row">
      <button className="btn btn-ghost btn-sm" onClick={() => onOpenTrack(primary.track)}>Learn more: {trackTitle(primary.track)} <Icon name="arrow" size={14} /></button>
      <button className="btn btn-ghost btn-sm" onClick={() => onOpenTool("messages")}>Client message templates <Icon name="arrow" size={14} /></button>
    </div>
    <p className="tools-muted">These steps come from simple rules for common VA tasks. If something in the task isn't covered, ask the client; never guess about money, access or private data.</p>
  </div>;
}

function DraftReview() {
  const [draft, setDraft] = useState("");
  const [kind, setKind] = useState<"message" | "document">("message");
  const [shown, setShown] = useState(false);
  const checks = useMemo(() => (shown && draft.trim() ? reviewDraft(draft, kind) : []), [draft, kind, shown]);
  const passed = checks.filter((check) => check.ok).length;
  return <div className="th-draft">
    <h2>Check my draft</h2>
    <p className="tools-muted">Paste a reply or document you wrote for the task. Simple rules check the things clients notice first. They can't check facts.</p>
    <div className="tools-seg" role="radiogroup" aria-label="What is the draft?">
      <button role="radio" aria-checked={kind === "message"} className={kind === "message" ? "is-picked" : ""} onClick={() => setKind("message")}>A message or email</button>
      <button role="radio" aria-checked={kind === "document"} className={kind === "document" ? "is-picked" : ""} onClick={() => setKind("document")}>A document or SOP</button>
    </div>
    <label className="sim-answer"><span className="sr-only">Your draft</span>
      <textarea rows={7} value={draft} maxLength={MAX_CHARS} onChange={(event) => { setDraft(event.target.value); setShown(false); }} placeholder="Paste your draft here." />
    </label>
    <button className="btn btn-primary" onClick={() => setShown(true)} disabled={!draft.trim()}>Check my draft</button>
    {checks.length > 0 && <div className="tools-result" role="status">
      <h3>{passed} of {checks.length} checks met</h3>
      <ul className="sim-rubric">{checks.map((check) => <li key={check.id} className={check.ok ? "is-ok" : "is-miss"}>
        <Icon name={check.ok ? "check" : "alert"} size={16} />
        <span><b>{check.label}</b>{!check.ok && <small>{check.tip}</small>}</span>
      </li>)}</ul>
    </div>}
  </div>;
}
