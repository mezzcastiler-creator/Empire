import { LIMITS } from "../../shared/types";
import { fetchPage } from "../lib/api";
import type { Draft, ExtraDraft, ExtraKind, JobDraft } from "../state";
import { Field, Icon, Notice } from "./ui";

interface Props {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  onNext: () => void;
  onBack: () => void;
}

const EXTRA_HINT: Record<ExtraKind, string> = {
  Portfolio: "https://yourportfolio.netlify.app",
  Website: "https://yourname.com",
  LinkedIn: "https://www.linkedin.com/in/…",
};

const looksLikeUrl = (s: string) => /^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(s.trim());

export function RoleStep({ draft, update, onNext, onBack }: Props) {
  const job = draft.job;
  const setJob = (patch: Partial<JobDraft>) => update({ job: { ...job, ...patch } });

  async function readJob() {
    const url = job.url.trim();
    if (!looksLikeUrl(url)) {
      setJob({ status: "failed", message: "Please enter a full web address starting with https://" });
      return;
    }
    setJob({ status: "loading", message: undefined });
    const res = await fetchPage(url, "job");
    if (res.ok && res.text) {
      update({ job: { ...job, url, status: "ok", text: res.text, title: res.title, structured: res.structured, message: undefined } });
    } else {
      update({ job: { ...job, url, status: "failed", message: res.message, mode: "paste" } });
    }
  }

  const setExtra = (id: string, patch: Partial<ExtraDraft>) =>
    update({ extras: draft.extras.map((e) => (e.id === id ? { ...e, ...patch } : e)) });

  async function readExtra(e: ExtraDraft) {
    if (!looksLikeUrl(e.url)) {
      setExtra(e.id, { status: "failed", message: "Please enter a full web address starting with https://" });
      return;
    }
    setExtra(e.id, { status: "loading", message: undefined });
    const res = await fetchPage(e.url.trim(), "profile");
    setExtra(e.id, res.ok && res.text ? { status: "ok", text: res.text, message: undefined } : { status: "failed", message: res.message });
  }

  function addExtra(kind: ExtraKind) {
    if (draft.extras.length >= LIMITS.extraSources) return;
    update({ extras: [...draft.extras, { id: crypto.randomUUID(), kind, url: "", text: "", status: "idle" }] });
  }

  const jobLen = job.text.trim().length;
  const jobReady = jobLen === 0 || jobLen >= 80;
  const pendingLinks = job.status === "loading" || draft.extras.some((e) => e.status === "loading");

  return (
    <main className="fade-in">
      <header className="step-head">
        <p className="eyebrow">Step 2 of 4 · Add job description</p>
        <h1>The role you want <span className="faint" style={{ fontFamily: "var(--sans)", fontSize: 16, fontWeight: 600 }}>optional</span></h1>
        <p>Adding the job posting makes answers far more relevant. Paste a link, or the description if the site can't be read automatically. You can skip this.</p>
      </header>

      {job.mode === "link" ? (
        <Field label="Job posting link">
          <div className="row">
            <input
              className="input"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://company.com/careers/role"
              value={job.url}
              onChange={(e) => setJob({ url: e.target.value, status: "idle", message: undefined })}
              onKeyDown={(e) => e.key === "Enter" && readJob()}
            />
            <button className="btn btn-ghost" style={{ flex: "none" }} disabled={!job.url.trim() || job.status === "loading"} onClick={readJob}>
              {job.status === "loading" ? <span className="spinner" style={{ color: "var(--gold)" }} /> : "Read"}
            </button>
          </div>
        </Field>
      ) : null}

      {job.status === "ok" && (
        <Notice kind="ok">
          <p>
            Read successfully{job.title ? <> · <b>{job.title}</b></> : null}
            {job.structured ? " (structured job data found)" : ""}.
          </p>
          <p className="small">Check the text below and trim anything that isn't part of the job.</p>
        </Notice>
      )}
      {job.status === "failed" && job.message && <Notice kind="error">{job.message}</Notice>}

      {(job.status === "ok" || job.mode === "paste") && (
        <Field label={job.mode === "paste" ? "Paste the job description" : "Job description text"} hint={`${job.text.length.toLocaleString()} / ${LIMITS.jobChars.toLocaleString()} characters`}>
          <textarea
            className="textarea tall"
            placeholder="Paste the full job posting: title, company, responsibilities, requirements…"
            value={job.text}
            maxLength={LIMITS.jobChars}
            onChange={(e) => setJob({ text: e.target.value })}
          />
        </Field>
      )}

      <button
        className="btn btn-text"
        onClick={() => setJob(job.mode === "link" ? { mode: "paste", status: job.status === "ok" ? "ok" : "idle", message: undefined } : { mode: "link", status: "idle", message: undefined })}
      >
        {job.mode === "link" ? "Paste the description instead" : "Use a link instead"}
      </button>

      <hr className="rule" />

      <h3 style={{ marginBottom: 6 }}>More about you</h3>
      <p className="muted small" style={{ margin: "0 0 20px" }}>
        Optional. Public pages are read only if they're openly accessible. If a page can't be read, you'll be told, and you can paste text from it
        instead.
      </p>

      {draft.extras.map((e) => (
        <div key={e.id} className="field">
          <span className="field-label">
            {e.kind}
            <button className="icon-btn" aria-label={`Remove ${e.kind}`} onClick={() => update({ extras: draft.extras.filter((x) => x.id !== e.id) })}>
              <Icon name="x" size={16} />
            </button>
          </span>
          <div className="row">
            <input
              className="input"
              type="url"
              inputMode="url"
              placeholder={EXTRA_HINT[e.kind]}
              value={e.url}
              onChange={(ev) => setExtra(e.id, { url: ev.target.value, status: "idle", message: undefined })}
            />
            <button className="btn btn-ghost" style={{ flex: "none" }} disabled={!e.url.trim() || e.status === "loading"} onClick={() => readExtra(e)}>
              {e.status === "loading" ? <span className="spinner" style={{ color: "var(--gold)" }} /> : "Read"}
            </button>
          </div>
          {e.kind === "LinkedIn" && e.status === "idle" && (
            <div className="hint">LinkedIn usually requires sign-in, so automated reading often fails. Pasting your About and Experience sections works best.</div>
          )}
          {e.status === "ok" && <Notice kind="ok">Read {e.text.length.toLocaleString()} characters from this page.</Notice>}
          {e.status === "failed" && e.message && <Notice kind="error">{e.message}</Notice>}
          {(e.status === "failed" || e.status === "ok") && (
            <textarea
              className="textarea"
              style={{ marginTop: 10 }}
              placeholder={`Paste relevant text from your ${e.kind.toLowerCase()} here…`}
              value={e.text}
              maxLength={LIMITS.extraChars}
              onChange={(ev) => setExtra(e.id, { text: ev.target.value })}
            />
          )}
        </div>
      ))}

      {draft.extras.length < LIMITS.extraSources && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
          {(["Portfolio", "Website", "LinkedIn"] as ExtraKind[])
            .filter((k) => !draft.extras.some((e) => e.kind === k))
            .map((k) => (
              <button key={k} className="btn btn-ghost btn-sm" onClick={() => addExtra(k)}>
                <Icon name="plus" size={14} /> {k}
              </button>
            ))}
        </div>
      )}

      <Field label="Short background note" optional hint={`${draft.note.length} / ${LIMITS.noteChars}. Anything your resume doesn't show: a career change, a gap, what you're proud of.`}>
        <textarea
          className="textarea"
          style={{ minHeight: 100 }}
          placeholder="e.g. I'm moving from freelance community work into a full-time operations role…"
          value={draft.note}
          maxLength={LIMITS.noteChars}
          onChange={(e) => update({ note: e.target.value })}
        />
      </Field>

      <div className="step-actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-primary" disabled={!jobReady || pendingLinks} onClick={onNext}>
          {jobLen === 0 ? "Skip and continue" : "Continue"}
        </button>
      </div>
      {!jobReady && (
        <p className="hint" style={{ textAlign: "right" }}>
          The job description needs at least 80 characters.
        </p>
      )}
    </main>
  );
}
