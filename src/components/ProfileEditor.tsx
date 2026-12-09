import type { CandidateProfile, ExtractResult, JobProfile } from "../../shared/types";
import { Field, Icon, Notice } from "./ui";

interface Props {
  profile: ExtractResult;
  onChange: (p: ExtractResult) => void;
  onContinue: () => void;
  onBack: () => void;
}

const lines = (arr: string[]) => arr.join("\n");
const toList = (s: string) => s.split("\n").map((x) => x.replace(/^[•\-*]\s*/, "").trim()).filter(Boolean);

function ListField({ label, value, onChange, hint }: { label: string; value: string[]; onChange: (v: string[]) => void; hint?: string }) {
  return (
    <Field label={label} hint={hint ?? "One item per line."}>
      <textarea className="textarea" style={{ minHeight: 96 }} defaultValue={lines(value)} onBlur={(e) => onChange(toList(e.target.value))} />
    </Field>
  );
}

export function ProfileEditor({ profile, onChange, onContinue, onBack }: Props) {
  const c = profile.candidate;
  const j = profile.job;
  const setC = (patch: Partial<CandidateProfile>) => onChange({ ...profile, candidate: { ...c, ...patch } });
  const setJ = (patch: Partial<JobProfile>) => onChange({ ...profile, job: { ...j, ...patch } });

  return (
    <main className="fade-in">
      <header className="step-head">
        <p className="eyebrow">Step 3 of 4 · Review profile</p>
        <h2>
          Is this <em>you?</em>
        </h2>
        <p>Here's what was organised from your materials. Correct anything that's wrong or missing; your practice answers will be built from this profile.</p>
      </header>

      {profile.sourceNotes.length > 0 && (
        <Notice>
          {profile.sourceNotes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </Notice>
      )}

      <details className="disclose" open>
        <summary>
          Your profile <Icon name="chev" className="chev" />
        </summary>
        <div className="disclose-body">
          <Field label="Headline">
            <input className="input" value={c.headline} onChange={(e) => setC({ headline: e.target.value })} />
          </Field>
          <Field label="Summary">
            <textarea className="textarea" style={{ minHeight: 110 }} value={c.summary} onChange={(e) => setC({ summary: e.target.value })} />
          </Field>
          <ListField label="Skills" value={c.skills} onChange={(v) => setC({ skills: v })} />
        </div>
      </details>

      <details className="disclose">
        <summary>
          Experience · {c.experience.length} {c.experience.length === 1 ? "role" : "roles"} <Icon name="chev" className="chev" />
        </summary>
        <div className="disclose-body">
          {c.experience.map((e, i) => (
            <div className="exp" key={i}>
              <div className="exp-grid">
                <input className="input" aria-label="Role" placeholder="Role" value={e.role} onChange={(ev) => setC({ experience: c.experience.map((x, k) => (k === i ? { ...x, role: ev.target.value } : x)) })} />
                <input className="input" aria-label="Organisation" placeholder="Organisation" value={e.organization} onChange={(ev) => setC({ experience: c.experience.map((x, k) => (k === i ? { ...x, organization: ev.target.value } : x)) })} />
                <input className="input span2" aria-label="Period" placeholder="Period, e.g. 2019 – 2022" value={e.period} onChange={(ev) => setC({ experience: c.experience.map((x, k) => (k === i ? { ...x, period: ev.target.value } : x)) })} />
                <textarea
                  className="textarea span2"
                  style={{ minHeight: 110 }}
                  aria-label="Highlights"
                  placeholder="Responsibilities and achievements, one per line"
                  defaultValue={lines(e.highlights)}
                  onBlur={(ev) => setC({ experience: c.experience.map((x, k) => (k === i ? { ...x, highlights: toList(ev.target.value) } : x)) })}
                />
              </div>
              <button className="btn btn-text btn-sm" onClick={() => setC({ experience: c.experience.filter((_, k) => k !== i) })}>
                Remove this role
              </button>
            </div>
          ))}
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => setC({ experience: [...c.experience, { role: "", organization: "", period: "", highlights: [] }] })}>
            <Icon name="plus" size={14} /> Add a role
          </button>
        </div>
      </details>

      <details className="disclose">
        <summary>
          Education, certifications &amp; projects <Icon name="chev" className="chev" />
        </summary>
        <div className="disclose-body">
          <ListField label="Education" value={c.education} onChange={(v) => setC({ education: v })} />
          <ListField label="Certifications & training" value={c.certifications} onChange={(v) => setC({ certifications: v })} />
          <ListField label="Projects" value={c.projects} onChange={(v) => setC({ projects: v })} />
          <ListField label="Achievements" value={c.achievements} onChange={(v) => setC({ achievements: v })} hint="Only real, verifiable achievements. One per line." />
        </div>
      </details>

      <details className="disclose">
        <summary>
          The role · {j.title} <Icon name="chev" className="chev" />
        </summary>
        <div className="disclose-body">
          <div className="exp-grid">
            <Field label="Job title">
              <input className="input" value={j.title} onChange={(e) => setJ({ title: e.target.value })} />
            </Field>
            <Field label="Company">
              <input className="input" value={j.company} onChange={(e) => setJ({ company: e.target.value })} />
            </Field>
          </div>
          <ListField label="Responsibilities" value={j.responsibilities} onChange={(v) => setJ({ responsibilities: v })} />
          <ListField label="Qualifications" value={j.qualifications} onChange={(v) => setJ({ qualifications: v })} />
          <ListField label="Required skills" value={j.requiredSkills} onChange={(v) => setJ({ requiredSkills: v })} />
        </div>
      </details>

      <div className="step-actions">
        <button className="btn btn-ghost" onClick={onBack}>
          Back
        </button>
        <button className="btn btn-primary" onClick={onContinue}>
          Looks right, continue
        </button>
      </div>
    </main>
  );
}
