import { useEffect, useState } from "react";
import { LANGUAGE_LABELS, type Language, type Materials } from "../../shared/types";
import { getStatus, type ServiceStatus } from "../lib/api";
import { describeRedactions, type RedactionCounts } from "../lib/redact";
import type { Draft } from "../state";
import { Field, Icon, Notice } from "./ui";

interface Props {
  draft: Draft;
  update: (patch: Partial<Draft>) => void;
  materials: Materials;
  counts: RedactionCounts;
  onAnalyze: () => void;
  onBack: () => void;
}

export function ReviewStep({ draft, update, materials, counts, onAnalyze, onBack }: Props) {
  const [status, setStatus] = useState<ServiceStatus | null | "loading">("loading");
  const [adult, setAdult] = useState(false);

  useEffect(() => {
    getStatus().then(setStatus);
  }, []);

  const masked = describeRedactions(counts);
  const tier = status !== "loading" && status ? status.tier : "unknown";
  const statusUnavailable = status === null;
  const notConfigured = status !== "loading" && status !== null && !status.aiConfigured;
  const freeTierRestricted = status !== "loading" && status !== null && status.aiConfigured && status.tier === "free";
  const sentChars = materials.resumeText.length + materials.jobText.length + materials.extraSources.reduce((a, s) => a + s.text.length, 0) + (materials.note?.length ?? 0);

  return (
    <main className="fade-in">
      <header className="step-head">
        <p className="eyebrow">Step 3 of 4 · Review &amp; consent</p>
        <h2>Review &amp; analyse</h2>
        <p>One check before your profile is built: review the information and understand what stays in this browser.</p>
      </header>

      <section className="panel">
        <h3>
          <Icon name="shield" size={18} /> Privacy shield
        </h3>
        <p className="muted small" style={{ margin: 0 }}>
          {masked.length ? <>{tier === "free" ? "Detected and masked for local profile preparation: " : "Masked before sending: "}{masked.join(", ")}.</> : "No contact details or ID numbers were detected."} Your interview answers
          don't need them.
        </p>
        <div style={{ marginTop: 18 }}>
          <Field label={tier === "free" ? "Your name, to mask in the profile" : "Your name, to hide from the AI"} hint="Every mention of this name is replaced with [NAME]. Leave it blank to keep it.">
            <input className="input" value={draft.name} autoComplete="name" onChange={(e) => update({ name: e.target.value })} placeholder="e.g. Juan Dela Cruz" />
          </Field>
        </div>
        <details className="disclose">
          <summary>
            Review the resume and job text ({sentChars.toLocaleString()} characters) <Icon name="chev" className="chev" />
          </summary>
          <div className="disclose-body">
            <textarea
              className="textarea tall"
              readOnly
              value={[
                "— RESUME —",
                materials.resumeText,
                "",
                "— JOB —",
                materials.jobText,
                ...materials.extraSources.flatMap((s) => ["", `— ${s.label.toUpperCase()} —`, s.text]),
                ...(materials.note ? ["", "— NOTE —", materials.note] : []),
              ].join("\n")}
              aria-label="Resume and job text used to build your profile"
            />
          </div>
        </details>
      </section>

      <section style={{ margin: "30px 0" }}>
        <span className="field-label">Answer language</span>
        <div className="segmented" role="group" aria-label="Answer language">
          {(Object.keys(LANGUAGE_LABELS) as Language[]).map((l) => (
            <button key={l} aria-pressed={draft.language === l} onClick={() => update({ language: l })}>
              {LANGUAGE_LABELS[l]}
            </button>
          ))}
        </div>
      </section>

      <section className="panel">
        <h3>How your information is handled</h3>
        <ul className="bullets" style={{ margin: "4px 0 16px" }}>
          <li>{tier === "paid" ? "Your resume file stays on your device. If you choose to use generative AI, the masked text above is sent to Google's Gemini API for analysis. Your reviewed profile and question text are also sent when you request a live AI suggestion." : "Your resume and reviewed profile stay in this browser. InterviewMate organises your profile locally and does not send your resume to Gemini."}</li>
          {tier === "free" ? (
            <>
              <li>Free mode does not call Gemini. Your resume text is organised locally in this browser, and your interview practice drafts are created locally. No resume or custom question is sent to Google.</li>
              <li>Identifier masking is still applied as an extra precaution, but it is not full anonymisation. Keep sensitive details out of practice samples and review every extracted field before using it.</li>
              <li>Generative AI on a real resume or custom live interview question requires the site owner to configure paid Gemini access and active Pro membership. You can still use the local practice coach without paying.</li>
            </>
          ) : tier === "paid" ? (
            <li>This site reports Gemini's paid tier. If you choose to use generative AI, the masked text may be sent to Google's Gemini API. Review Google's current data terms before sending real resume information.</li>
          ) : (
            <li>The app has not confirmed the AI data tier. You can still continue with the local profile organiser; it does not require an AI service.</li>
          )}
          <li>Your resume and interview profile are kept in this browser session and are not saved to your InterviewMate account. Learning progress may be saved separately when you use the Academy; it does not include your resume. Closing this tab clears the current resume and interview workspace.</li>
        </ul>
        <label className="check" style={{ marginBottom: 12 }}>
          <input type="checkbox" checked={draft.consent} onChange={(e) => update({ consent: e.target.checked })} />
          <span>{tier === "paid" ? "I understand how my data is handled and agree to send the masked text above for AI analysis if I choose the paid AI feature." : "I understand my resume will be organised locally in this browser and will not be sent to Gemini in this mode."}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
          <span>I'm 18 or older.</span>
        </label>
        {tier === "paid" && <p className="hint" style={{ marginTop: 16 }}>Review Google's current data terms before sending resume information to generative AI. <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Read Google's terms</a>.</p>}
      </section>

      {statusUnavailable && (
        <Notice kind="info">We couldn't confirm the AI service. You can still build a profile privately in this browser using the local organiser. No resume text will be sent to Gemini.</Notice>
      )}
      {notConfigured && (
        <Notice kind="info">Generative AI is not connected on this site yet. You can continue with the local profile organiser and practice coach at no AI usage cost.</Notice>
      )}
      {freeTierRestricted && (
        <Notice kind="info">Free mode uses a local profile organiser and practice coach. Your resume and custom interview questions are not sent to Gemini. Generative AI requires the site owner to configure paid AI and Pro access.</Notice>
      )}

      <div className="step-actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-primary" disabled={!draft.consent || !adult} onClick={onAnalyze}>
          {tier !== "paid" ? "Build my profile privately" : "Continue to profile review"}
        </button>
      </div>
    </main>
  );
}
