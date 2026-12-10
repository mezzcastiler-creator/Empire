import { useEffect, useMemo, useState } from "react";
import type { AnswerStyle, CopilotSuggestion } from "../../shared/types";
import { highlightSegments } from "../lib/highlight";
import { CopyButton, Icon, Notice } from "./ui";

export interface SuggestionItem {
  id: string;
  question: string;
  status: "loading" | "done" | "error";
  suggestion?: CopilotSuggestion;
  error?: string;
  /** True when this is a hand-written example rather than live AI output. */
  illustrative?: boolean;
  /** True when generated locally in the browser without a generative AI service. */
  localDraft?: boolean;
  startedAt?: number;
  /** Round trip measured in the browser (ms). */
  clientMs?: number;
  attempts?: number;
  retrying?: boolean;
  /** How many times the same question was detected again (no new AI call made). */
  duplicateHits?: number;
  /** Which version was requested: normal, shorter or simpler. */
  style?: AnswerStyle;
  /** Why a local draft was shown instead of an AI answer (timeout, offline, busy…). */
  fallbackNote?: string;
}

const SUPPORT = {
  strong: { cls: "ok", label: "Verified against your resume" },
  partial: { cls: "warn", label: "Partly verified: check flagged items" },
  none: { cls: "none", label: "Not supported by your resume" },
} as const;

const KIND_LABEL = { claim: "Claim", number: "Number", date: "Date", name: "Name", "job-only": "From job post" } as const;
const STYLE_LABEL: Record<AnswerStyle, string> = { default: "", shorter: "Shorter version", simpler: "Simpler version" };

function Elapsed({ since }: { since?: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(t);
  }, []);
  if (!since) return null;
  return <span className="elapsed">{((now - since) / 1000).toFixed(1)} s</span>;
}

const secs = (ms?: number) => (ms === undefined ? "" : `${(ms / 1000).toFixed(1)} s`);

/** Answer text with verified phrases highlighted and a quick word-by-word reveal (skipped in reduced motion). */
function AnswerText({ text, phrases, animate }: { text: string; phrases: string[]; animate: boolean }) {
  const segs = useMemo(() => highlightSegments(text, phrases), [text, phrases]);
  let w = 0;
  const words = (t: string) =>
    t.split(/(\s+)/).map((part, i) => {
      if (!animate || /^\s+$/.test(part) || !part) return <span key={i}>{part}</span>;
      const delay = Math.min(w++ * 18, 520);
      return (
        <span key={i} className="word" style={{ animationDelay: `${delay}ms` }}>
          {part}
        </span>
      );
    });
  return (
    <>
      {segs.map((s, i) =>
        s.kind === "hl" ? (
          <mark key={i} className="hl" title="Verified against your resume">
            {words(s.text)}
          </mark>
        ) : s.kind === "ph" ? (
          <mark key={i} className="ph">
            {s.text}
          </mark>
        ) : (
          <span key={i}>{words(s.text)}</span>
        ),
      )}
    </>
  );
}

interface Props {
  item: SuggestionItem;
  latest?: boolean;
  /** The main answer in the live workspace: largest type and the full action row. */
  hero?: boolean;
  onRegenerate?: (style?: AnswerStyle) => void;
}

export function SuggestionCard({ item, latest, hero, onRegenerate }: Props) {
  const s = item.suggestion;
  const [showAlt, setShowAlt] = useState(false);
  const shown = showAlt && s?.alternative ? s.alternative : s?.answer ?? "";
  const phrases = useMemo(() => (showAlt ? [] : (s?.verified ?? []).map((v) => v.text)), [s, showAlt]);
  const busy = item.status === "loading";

  return (
    <article className={`sugg fade-in ${latest ? "latest" : ""} ${hero ? "hero-answer" : ""}`} aria-live={latest ? "polite" : undefined} aria-busy={busy}>
      <div className="sugg-q">
        <p className="label">Interviewer's question</p>
        <p>{s?.question || item.question}</p>
        {!!item.duplicateHits && <p className="small faint" style={{ marginTop: 4, fontWeight: 500 }}>Heard again: reused this answer instead of asking the AI twice.</p>}
      </div>

      {busy && (
        <div className="sugg-loading" role="status">
          <span className="dots"><i /><i /><i /></span>
          <span style={{ flex: "none" }}>{item.retrying ? "Connection dropped, trying once more…" : item.style && item.style !== "default" ? `Writing a ${item.style} version…` : "Waiting for the AI…"}</span>
          <span className="thinking-line" aria-hidden="true" />
          <Elapsed since={item.startedAt} />
        </div>
      )}

      {item.status === "error" && (
        <div className="sugg-body">
          <Notice kind="error">{item.error}</Notice>
        </div>
      )}

      {item.status === "done" && s && (
        <div className="sugg-body">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
            {!item.localDraft && <span className={`badge ${SUPPORT[s.support].cls}`}>{SUPPORT[s.support].label}</span>}
            {item.localDraft ? <span className="badge sample">Local practice draft · not AI</span> : item.illustrative ? <span className="badge sample">Illustrative example · not live AI</span> : <span className="badge">AI-generated</span>}
            {item.style && item.style !== "default" && <span className="badge">{STYLE_LABEL[item.style]}</span>}
          </div>
          {item.fallbackNote && <p className="small faint sugg-fallback" role="note">{item.fallbackNote}</p>}
          <p className="label">{showAlt ? "Honest alternative" : "Suggested answer"}</p>
          <p className="sugg-answer" key={shown}>
            <AnswerText text={shown} phrases={phrases} animate={Boolean(latest)} />
          </p>
          {phrases.length > 0 && <p className="small faint" style={{ margin: "8px 0 0" }}>Underlined phrases are verified against your resume.</p>}
          {s.alternative && (
            <button className="btn btn-text btn-sm" style={{ marginLeft: -6, marginTop: 6 }} onClick={() => setShowAlt(!showAlt)}>
              {showAlt ? "Show the original suggestion" : "Show an honest alternative using only verified facts"}
            </button>
          )}

          <div className="sugg-meta">
            {s.keyPoints.length > 0 && !showAlt && (
              <div>
                <p className="label">Key points</p>
                <ul>{s.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
              </div>
            )}
            <div>
              <p className="label">{item.localDraft ? "Profile details used locally" : "Based on (from your resume)"}</p>
              {s.evidence.length ? (
                <ul className="evidence">{s.evidence.map((k, i) => <li key={i}>“{k}”</li>)}</ul>
              ) : (
                <p className="small muted" style={{ margin: 0 }}>No matching detail was found in the profile for this answer.</p>
              )}
            </div>
            {s.unsupported.length > 0 && !showAlt && (
              <div className="flags">
                <p className="label" style={{ color: "#8a5a12" }}>Couldn't verify: don't say these unless they're true</p>
                <ul>
                  {s.unsupported.map((u, i) => (
                    <li key={i}>
                      <span className="flag-kind">{KIND_LABEL[u.kind]}</span> <b>{u.text}</b>. {u.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {s.missingEvidence && (
              <Notice kind="warn">
                <p><b>Missing evidence:</b> {s.missingEvidence}</p>
              </Notice>
            )}
          </div>
        </div>
      )}

      {(item.status === "done" || item.status === "error") && (
        <div className={hero ? "answer-actions" : "sugg-tools"}>
          {s ? <CopyButton text={shown} label="Copy answer" /> : hero ? null : <span />}
          {onRegenerate && (
            <button className="btn btn-text btn-sm" onClick={() => onRegenerate("default")}>
              <Icon name="refresh" size={16} /> Regenerate
            </button>
          )}
          {onRegenerate && hero && s && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => onRegenerate("shorter")}>
                Shorter answer
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => onRegenerate("simpler")}>
                Simpler answer
              </button>
            </>
          )}
          {item.status === "done" && !item.illustrative && item.clientMs !== undefined && (
            <span className="timing">
              Answered in {secs(item.clientMs)}
              {s?.timing ? ` · AI ${secs(s.timing.modelMs)}` : ""}
              {item.attempts && item.attempts > 1 ? " · after 1 retry" : ""}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
