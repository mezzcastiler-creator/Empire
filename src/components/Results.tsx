import { useState } from "react";
import { LANGUAGE_LABELS, type AnalysisResult, type ExtractResult, type InterviewQuestion, type Language, type QuestionSet } from "../../shared/types";
import { briefToText, downloadText, questionToText } from "../lib/brief";
import { CopyButton, Icon, Notice, WithPlaceholders } from "./ui";

export interface SectionState<T> {
  status: "idle" | "loading" | "done" | "error";
  data?: T;
  error?: string;
  progress: number;
}

export type ResultStage = "analysis" | "behavioral" | "role";

interface Props {
  profile: ExtractResult;
  analysis: SectionState<AnalysisResult>;
  behavioral: SectionState<QuestionSet>;
  role: SectionState<QuestionSet>;
  language: Language;
  onLanguage: (l: Language) => void;
  onRetry: (stage: ResultStage) => void;
  onEditProfile: () => void;
  onRestart: () => void;
  onBack: () => void;
  localMode?: boolean;
}

const FIT_LABEL = { strong: "Strong fit", good: "Good fit", partial: "Partial fit", stretch: "Stretch role" } as const;
type Tab = "overview" | "questions" | "plan";

function Loading({ label, progress }: { label: string; progress: number }) {
  return (
    <div className="notice info" role="status">
      <span className="spinner" style={{ color: "var(--gold)", marginTop: 3 }} />
      <div>
        <p>{label}</p>
        <p className="small muted">{progress > 0 ? `Writing… ${progress.toLocaleString()} characters received` : "Waiting for the AI…"}</p>
      </div>
    </div>
  );
}

function Failed({ error, onRetry }: { error?: string; onRetry: () => void }) {
  return (
    <Notice kind="error">
      <p>{error ?? "Something went wrong."}</p>
      <button className="btn btn-ghost btn-sm" style={{ marginTop: 10 }} onClick={onRetry}>
        Try again
      </button>
    </Notice>
  );
}

function Question({ q, n }: { q: InterviewQuestion; n: number }) {
  return (
    <details className="q">
      <summary>
        <span className="qn">{n}</span>
        <span>
          <span className="qcat">{q.category}</span>
          <span className="qtext">{q.question}</span>
        </span>
        <Icon name="chev" className="chev" />
      </summary>
      <div className="q-body">
        {q.whyAsked && <p className="why">{q.whyAsked}</p>}
        <div className="answer">
          <p>
            <WithPlaceholders text={q.answer} />
          </p>
          <div className="answer-tools">
            <CopyButton text={q.answer} label="Copy answer" />
            <CopyButton text={questionToText(q)} label="Copy all" />
          </div>
        </div>
        {q.needsPersonalDetail && (
          <div className="personal">
            <Icon name="info" size={16} />
            <span>
              <b>Make it yours:</b> {q.needsPersonalDetail}
            </span>
          </div>
        )}
        {q.star && (
          <>
            <div className="sub-label">STAR structure</div>
            <div className="star">
              <div><b>S</b><span>{q.star.situation}</span></div>
              <div><b>T</b><span>{q.star.task}</span></div>
              <div><b>A</b><span>{q.star.action}</span></div>
              <div><b>R</b><span><WithPlaceholders text={q.star.result} /></span></div>
            </div>
          </>
        )}
        {q.keyPoints.length > 0 && (
          <>
            <div className="sub-label">Remember to mention</div>
            <ul className="bullets">{q.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
          </>
        )}
        {q.followUps.length > 0 && (
          <>
            <div className="sub-label">Likely follow-ups</div>
            <ul className="bullets">{q.followUps.map((k, i) => <li key={i}>{k}</li>)}</ul>
          </>
        )}
      </div>
    </details>
  );
}

function RestartButton({ onRestart }: { onRestart: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <button
      className="btn btn-text btn-sm"
      onClick={() => {
        if (armed) onRestart();
        else {
          setArmed(true);
          setTimeout(() => setArmed(false), 4000);
        }
      }}
    >
      {armed ? "Tap again to clear everything" : "Start over"}
    </button>
  );
}

export function Results({ profile, analysis, behavioral, role, language, onLanguage, onRetry, onEditProfile, onRestart, onBack, localMode = false }: Props) {
  const [tab, setTab] = useState<Tab>("overview");
  const a = analysis.data;
  const allQuestions = [...(role.data?.questions ?? []), ...(behavioral.data?.questions ?? [])];
  const busy = [analysis, behavioral, role].some((s) => s.status === "loading");
  const job = profile.job;

  return (
    <main className="fade-in">
      <header className="results-head">
        <button className="btn btn-text no-print" style={{ marginLeft: -6 }} onClick={onBack}>← Back to your interview</button>
        <p className="eyebrow">Interview Preparation</p>
        <h1>{job.title !== "Not stated" ? job.title : "Your next role"}</h1>
        <p className="muted" style={{ margin: "8px 0 0" }}>
          {job.company !== "Not stated" ? job.company : "Company not stated"}
          {job.location ? ` · ${job.location}` : ""}
        </p>
        {a && (
          <div className={`fit ${a.alignment.fitLevel}`}>
            <i /> {FIT_LABEL[a.alignment.fitLevel]}
          </div>
        )}
        <div className="toolbar no-print">
          <div className="segmented" role="group" aria-label="Answer language">
            {(Object.keys(LANGUAGE_LABELS) as Language[]).map((l) => (
              <button key={l} aria-pressed={language === l} disabled={busy} onClick={() => l !== language && onLanguage(l)}>
                {LANGUAGE_LABELS[l]}
              </button>
            ))}
          </div>
        </div>
      </header>

      {localMode && <Notice kind="info">Private local preparation pack — not generative AI. The profile review and question frameworks were created in this browser from the information you checked. Personal details were not sent to Gemini. Replace every bracketed prompt with a true example before using an answer.</Notice>}

      <div className="tabs" role="tablist">
        {([
          ["overview", "Overview"],
          ["questions", `Questions${allQuestions.length ? ` · ${allQuestions.length}` : ""}`],
          ["plan", "Gaps & plan"],
        ] as [Tab, string][]).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="fade-in">
          {analysis.status === "loading" && <div className="section"><Loading label="Assessing your fit for this role…" progress={analysis.progress} /></div>}
          {analysis.status === "error" && <div className="section"><Failed error={analysis.error} onRetry={() => onRetry("analysis")} /></div>}
          {a && (
            <>
              <section className="section">
                <div className="section-title"><span className="n">i.</span><h2>Your profile</h2></div>
                <p className="prose">{a.profileSummary}</p>
              </section>
              <section className="section">
                <div className="section-title"><span className="n">ii.</span><h2>Role alignment</h2></div>
                <p className="prose" style={{ marginBottom: 18 }}>{a.alignment.verdict}</p>
                <ul className="list-clean">
                  {a.alignment.matches.map((m, i) => (
                    <li className="item" key={i}><strong>{m.requirement}</strong><p>{m.evidence}</p></li>
                  ))}
                </ul>
              </section>
              <section className="section">
                <div className="section-title"><span className="n">iii.</span><h2>Strengths</h2></div>
                <ul className="list-clean">
                  {a.strengths.map((s, i) => (
                    <li className="item" key={i}><strong>{s.title}</strong><p>{s.evidence}</p></li>
                  ))}
                </ul>
              </section>
              {a.transferableSkills.length > 0 && (
                <section className="section">
                  <div className="section-title"><span className="n">iv.</span><h2>Transferable skills</h2></div>
                  <ul className="list-clean">
                    {a.transferableSkills.map((s, i) => (
                      <li className="item" key={i}><strong>{s.skill}</strong><p>{s.howItApplies}</p></li>
                    ))}
                  </ul>
                </section>
              )}
              <div className="section no-print">
                <button className="btn btn-primary btn-block" onClick={() => { setTab("questions"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  Practise the likely questions
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "questions" && (
        <div className="fade-in">
          <section className="section">
            <div className="section-title"><span className="n">i.</span><h2>Core questions</h2></div>
            {role.status === "loading" && <Loading label="Writing your introduction, motivation and role questions…" progress={role.progress} />}
            {role.status === "error" && <Failed error={role.error} onRetry={() => onRetry("role")} />}
            {role.data?.questions.map((q, i) => <Question q={q} n={i + 1} key={`r${i}`} />)}
          </section>
          <section className="section">
            <div className="section-title"><span className="n">ii.</span><h2>Behavioural · STAR</h2></div>
            {behavioral.status === "loading" && <Loading label="Building STAR answers from your real experience…" progress={behavioral.progress} />}
            {behavioral.status === "error" && <Failed error={behavioral.error} onRetry={() => onRetry("behavioral")} />}
            {behavioral.data?.questions.map((q, i) => <Question q={q} n={(role.data?.questions.length ?? 0) + i + 1} key={`b${i}`} />)}
          </section>
          {allQuestions.length > 0 && (
            <p className="hint">
              Highlighted <mark className="ph">[brackets]</mark> mark details only you know. Fill them in before your interview, and never claim anything you
              can't back up.
            </p>
          )}
        </div>
      )}

      {tab === "plan" && (
        <div className="fade-in">
          {analysis.status === "loading" && <div className="section"><Loading label="Reviewing gaps and recruiter perspective…" progress={analysis.progress} /></div>}
          {analysis.status === "error" && <div className="section"><Failed error={analysis.error} onRetry={() => onRetry("analysis")} /></div>}
          {a && (
            <>
              <section className="section">
                <div className="section-title"><span className="n">i.</span><h2>Gaps, handled honestly</h2></div>
                {a.gaps.length === 0 && <p className="prose">No significant gaps were found against this posting.</p>}
                <ul className="list-clean">
                  {a.gaps.map((g, i) => (
                    <li className="item" key={i}>
                      <strong>{g.gap}<span className={`sev ${g.severity}`}>{g.severity}</span></strong>
                      <p>{g.howToAddress}</p>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="section">
                <div className="section-title"><span className="n">ii.</span><h2>The recruiter's view</h2></div>
                <p className="prose">{a.recruiterView.firstImpression}</p>
                {a.recruiterView.concerns.length > 0 && (
                  <>
                    <div className="sub-label">They may worry about</div>
                    <ul className="bullets">{a.recruiterView.concerns.map((c, i) => <li key={i}>{c}</li>)}</ul>
                  </>
                )}
                {a.recruiterView.whatWouldImpress.length > 0 && (
                  <>
                    <div className="sub-label">What would impress them</div>
                    <ul className="bullets">{a.recruiterView.whatWouldImpress.map((c, i) => <li key={i}>{c}</li>)}</ul>
                  </>
                )}
              </section>
              <section className="section">
                <div className="section-title"><span className="n">iii.</span><h2>Preparation plan</h2></div>
                <ol className="list-clean">
                  {a.preparationPlan.map((p, i) => (
                    <li className="item" key={i}><strong>{i + 1}. {p.action}</strong><p>{p.why}</p></li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </div>
      )}

      <hr className="rule" />
      <div className="no-print" style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button
          className="btn btn-ghost btn-sm"
          disabled={!a && allQuestions.length === 0}
          onClick={() => downloadText(`interview-brief-${(job.company || "role").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.txt`, briefToText(profile, a ?? null, allQuestions))}
        >
          <Icon name="download" size={15} /> Download brief
        </button>
        <CopyButton text={briefToText(profile, a ?? null, allQuestions)} label="Copy full brief" />
        <button className="btn btn-text btn-sm" onClick={onEditProfile} disabled={busy}>Edit profile details</button>
        <RestartButton onRestart={onRestart} />
      </div>
      <p className="hint" style={{ marginTop: 18 }}>
        AI-generated guidance. Review every answer and say it in your own words. Your data isn't saved: download the brief if you want to keep it.
      </p>
    </main>
  );
}
