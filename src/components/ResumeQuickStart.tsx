import { useMemo, useRef, useState } from "react";
import type { ExtractResult } from "../../shared/types";
import { ExtractError, cleanExtracted, extractResume } from "../lib/extract";
import { buildLocalExtract } from "../lib/localCareerCoach";
import { describeRedactions, guessName, redact, totalRedactions } from "../lib/redact";
import { newestFirst, resumeCoverage } from "../lib/resumeQuestions";
import type { ResumeDraft } from "../state";
import { Icon, Notice } from "./ui";

interface Props {
  /** Questions free members get from their own resume before Pro. */
  freeQuestions: number;
  onStart: (profile: ExtractResult, resume: ResumeDraft, name: string) => void;
  onFullSetup?: () => void;
}

type Stage = "pick" | "reading" | "ready";

/**
 * Upload a resume and get interview questions from it, in one step. The file is read on this device,
 * the name and contact details are masked, and the profile is built locally: nothing is uploaded.
 */
export function ResumeQuickStart({ freeQuestions, onStart, onFullSetup }: Props) {
  const [stage, setStage] = useState<Stage>("pick");
  const [error, setError] = useState<string | null>(null);
  const [paste, setPaste] = useState(false);
  const [text, setText] = useState("");
  const [role, setRole] = useState("");
  const [result, setResult] = useState<{ profile: ExtractResult; resume: ResumeDraft; name: string; masked: string[] } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function build(raw: string, resume: ResumeDraft) {
    const name = guessName(raw);
    const r = redact(raw, { name });
    const profile = buildLocalExtract({ resumeText: r.text, jobText: "", extraSources: [] });
    const cov = resumeCoverage(profile);
    if (!cov.roles && !cov.education && !cov.projects && !cov.training && cov.skills < 2) {
      setError("We couldn't find work history, studies, projects or skills under clear headings (like Work Experience or Education). Check the file, or paste the text and add those headings.");
      setStage("pick");
      return;
    }
    setResult({ profile, resume, name, masked: totalRedactions(r.counts) ? describeRedactions(r.counts) : [] });
    setStage("ready");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setStage("reading");
    try {
      const r = await extractResume(file);
      build(r.text, { text: r.text, fileName: r.fileName, source: "file", truncated: r.truncated });
    } catch (err) {
      setError(err instanceof ExtractError ? err.message : "Something went wrong while reading the file. Please try again, or paste the text.");
      setStage("pick");
    } finally {
      if (input.current) input.current.value = "";
    }
  }

  function onPaste() {
    const t = cleanExtracted(text);
    if (t.replace(/\s/g, "").length < 120) {
      setError("That's too short to be a resume. Paste the whole thing, including your work history or studies.");
      return;
    }
    setError(null);
    build(t, { text: t, fileName: "", source: "paste", truncated: false });
  }

  const found = useMemo(() => {
    if (!result) return [];
    const c = result.profile.candidate;
    const rows: { icon: "briefcase" | "book" | "star" | "spark" | "check"; text: string }[] = [];
    newestFirst(c.experience).slice(0, 3).forEach((e) => rows.push({ icon: "briefcase", text: [e.role, e.organization && !/^self[- ]employed$/i.test(e.organization) ? e.organization : ""].filter(Boolean).join(" · ") + (e.period ? ` (${e.period})` : "") }));
    c.education.slice(0, 1).forEach((x) => rows.push({ icon: "book", text: x }));
    c.certifications.slice(0, 1).forEach((x) => rows.push({ icon: "star", text: x }));
    c.projects.slice(0, 1).forEach((x) => rows.push({ icon: "spark", text: x }));
    if (c.skills.length) rows.push({ icon: "check", text: `${c.skills.length} skills, like ${c.skills.slice(0, 3).join(", ")}` });
    return rows;
  }, [result]);

  if (stage === "ready" && result) {
    const cov = resumeCoverage(result.profile);
    return (
      <div className="rq rq-ready" aria-live="polite">
        <p className="rq-kicker"><Icon name="check" size={14} /> Your interview profile</p>
        <ul className="rq-found">
          {found.map((row) => <li key={row.text}><Icon name={row.icon} size={15} /><span>{row.text}</span></li>)}
        </ul>
        <p className="rq-note">
          {cov.roles ? `${cov.roles} ${cov.roles === 1 ? "role" : "roles"}` : "No work history yet"}
          {cov.results ? `, ${cov.results} ${cov.results === 1 ? "result" : "results"}` : ""}
          {cov.projects ? `, ${cov.projects} ${cov.projects === 1 ? "project" : "projects"}` : ""}. Questions are built from these lines.
          {result.masked.length ? ` Masked before use: ${result.masked.join(", ")}.` : ""}
        </p>
        <label className="rq-role">
          <span>Position you're applying for <small>(optional)</small></span>
          <input className="input" value={role} maxLength={80} onChange={(e) => setRole(e.target.value)} placeholder="e.g. E-commerce Virtual Assistant" />
        </label>
        <div className="rq-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              const p: ExtractResult = role.trim() ? { ...result.profile, job: { ...result.profile.job, title: role.trim().slice(0, 80) } } : result.profile;
              onStart(p, result.resume, result.name);
            }}
          >
            <Icon name="play" size={16} /> Start my interview
          </button>
          <button className="btn btn-text" onClick={() => { setResult(null); setStage("pick"); }}>Use a different resume</button>
        </div>
        <p className="rq-small">The first {freeQuestions} questions are free. Something wrong? {onFullSetup ? <button className="link-btn" onClick={onFullSetup}>Review every field</button> : "You can edit the profile later."}</p>
      </div>
    );
  }

  return (
    <div className="rq">
      {stage === "reading" ? (
        <div className="rq-reading" role="status"><span className="rq-spinner" aria-hidden="true" /> Reading your resume on this device…</div>
      ) : paste ? (
        <>
          <textarea className="textarea rq-paste" value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your resume text here, including your work history, studies and skills." aria-label="Resume text" />
          <div className="rq-actions">
            <button className="btn btn-primary" onClick={onPaste} disabled={!text.trim()}>Read my resume</button>
            <button className="btn btn-text" onClick={() => setPaste(false)}>Upload a file instead</button>
          </div>
        </>
      ) : (
        <>
          <button className="rq-drop" onClick={() => input.current?.click()}>
            <Icon name="file" size={22} />
            <span><b>Upload your resume</b><small>PDF, DOCX or TXT, up to 8 MB</small></span>
          </button>
          <input ref={input} type="file" hidden accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" onChange={(e) => onFile(e.target.files?.[0])} />
          <button className="btn btn-text btn-sm" onClick={() => setPaste(true)}>Paste the text instead</button>
        </>
      )}
      {error && <Notice kind="error">{error}</Notice>}
      <p className="rq-small"><Icon name="shield" size={13} /> Read on this device. Your name and contact details are masked, and nothing is uploaded or saved.</p>
    </div>
  );
}
