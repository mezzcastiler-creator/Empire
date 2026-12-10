import { useEffect, useMemo, useState } from "react";
import type { AnswerStyle, CopilotSuggestion } from "../../shared/types";
import { highlightSegments } from "../lib/highlight";
import { speak, stopSpeaking, ttsSupported } from "../live/tts";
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
  /** The AI is improving the quick answer in the background. */
  enhancing?: boolean;
  /** The quick on-device answer, kept after an AI answer replaced it. */
  quickDraft?: CopilotSuggestion;
  /** The earlier question when this one is a follow-up ("Tell me more"). */
  followUpOf?: string;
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
  /** Hide the question inside the card (the live screen shows it just above). */
  hideQuestion?: boolean;
  onRegenerate?: (style?: AnswerStyle) => void;
}

/** "Read aloud": plays the answer only when the person taps it, never by itself. */
function ReadAloud({ text }: { text: string }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stopSpeaking(), []);
  if (!ttsSupported()) return null;
  return (
    <button
      className="btn btn-ghost btn-sm"
      aria-pressed={playing}
      onClick={() => {
        if (playing) {
          stopSpeaking();
          setPlaying(false);
          return;
        }
        speak(text, { role: "coach", mine: false, onStart: () => setPlaying(true), onEnd: () => setPlaying(false) });
      }}
    >
      <Icon name={playing ? "stop" : "volume"} size={15} /> {playing ? "Stop" : "Read aloud"}
    </button>
  );
}

export function SuggestionCard({ item, latest, hero, hideQuestion, onRegenerate }: Props) {
  const [showQuick, setShowQuick] = useState(false);
  const s = showQuick && item.quickDraft ? item.quickDraft : item.suggestion;
  const isLocal = Boolean(item.localDraft || (showQuick && item.quickDraft));
  const [showAlt, setShowAlt] = useState(false);
  const shown = showAlt && s?.alternative ? s.alternative : s?.answer ?? "";
  const phrases = useMemo(() => (showAlt ? [] : (s?.verified ?? []).map((v) => v.text)), [s, showAlt]);
  const busy = item.status === "loading";
  const kind = isLocal ? "local" : item.illustrative ? "illustrative" : "ai";

  return (
    <article className={`sugg fade-in ${latest ? "latest" : ""} ${hero ? "hero-answer" : ""} is-${kind}`} aria-live={latest ? "polite" : undefined} aria-busy={busy}>
      {!hideQuestion && (
        <div className="sugg-q">
          <p className="label">{item.followUpOf ? "Follow-up question" : "Interviewer's question"}</p>
          <p>{s?.question || item.question}</p>
          {item.followUpOf && <p className="small faint" style={{ marginTop: 4 }}>Follow-up to: “{item.followUpOf}”</p>}
          {!!item.duplicateHits && <p className="small faint" style={{ marginTop: 4, fontWeight: 500 }}>Heard again: reused this answer instead of asking the AI twice.</p>}
        </div>
      )}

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
          <div className="sugg-status">
            {kind === "local" ? (
              <span className="badge sample" title="Made in your browser from your profile, in milliseconds. Not generative AI.">Quick answer · made on this device, not AI</span>
            ) : kind === "illustrative" ? (
              <span className="badge sample">Illustrative example · not live AI</span>
            ) : (
              <span className="badge ai">AI-enhanced answer</span>
            )}
            {kind === "ai" && <span className={`badge ${SUPPORT[s.support].cls}`}>{SUPPORT[s.support].label}</span>}
            {item.style && item.style !== "default" && <span className="badge">{STYLE_LABEL[item.style]}</span>}
            {item.enhancing && (
              <span className="enhancing" role="status">
                <span className="dots"><i /><i /><i /></span> {item.retrying ? "Connection dropped, trying once more…" : "Improving with AI…"}
              </span>
            )}
          </div>
          <p className="sugg-answer" key={shown}>
            <AnswerText text={shown} phrases={phrases} animate={Boolean(latest)} />
          </p>
          {hero && (
            <div className="answer-actions answer-actions-top">
              <CopyButton text={shown} label="Copy" />
              <ReadAloud text={shown} />
              {onRegenerate && (
                <>
                  <button className="btn btn-ghost btn-sm" onClick={() => onRegenerate("shorter")}>Shorter</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => onRegenerate("simpler")}>Simpler English</button>
                  <button className="btn btn-text btn-sm" onClick={() => onRegenerate("default")}><Icon name="refresh" size={15} /> Regenerate</button>
                </>
              )}
            </div>
          )}
          {item.fallbackNote && <p className="small faint sugg-fallback" role="note">{item.fallbackNote}</p>}
          {phrases.length > 0 && <p className="small faint" style={{ margin: "8px 0 0" }}>Underlined phrases are verified against your resume.</p>}
          {item.quickDraft && (
            <button className="btn btn-text btn-sm" style={{ marginLeft: -6, marginTop: 6 }} onClick={() => setShowQuick(!showQuick)}>
              {showQuick ? "Show the AI-enhanced answer" : "Show the quick answer from your profile"}
            </button>
          )}
          {s.alternative && (
            <button className="btn btn-text btn-sm" style={{ marginLeft: -6, marginTop: 6 }} onClick={() => setShowAlt(!showAlt)}>
              {showAlt ? "Show the original suggestion" : "Show an honest alternative using only verified facts"}
            </button>
          )}

          <div className="sugg-meta">
            <div>
              <p className="label">{isLocal ? "From your profile (used on this device)" : "Based on (from your resume)"}</p>
              {s.evidence.length ? (
                <ul className="evidence">{s.evidence.map((k, i) => <li key={i}>“{k}”</li>)}</ul>
              ) : (
                <p className="small muted" style={{ margin: 0 }}>No matching detail was found in the profile for this answer.</p>
              )}
            </div>
            {s.keyPoints.length > 0 && !showAlt && (
              <div>
                <p className="label">Key points</p>
                <ul>{s.keyPoints.map((k, i) => <li key={i}>{k}</li>)}</ul>
              </div>
            )}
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
                <p><b>Check before you say it:</b> {s.missingEvidence}</p>
              </Notice>
            )}
          </div>
        </div>
      )}

      {(item.status === "done" || item.status === "error") && !hero && (
        <div className="sugg-tools">
          {s ? <CopyButton text={shown} label="Copy answer" /> : <span />}
          {onRegenerate && (
            <button className="btn btn-text btn-sm" onClick={() => onRegenerate("default")}>
              <Icon name="refresh" size={16} /> Regenerate
            </button>
          )}
        </div>
      )}
      {item.status === "error" && hero && onRegenerate && (
        <div className="answer-actions">
          <button className="btn btn-primary btn-sm" onClick={() => onRegenerate("default")}><Icon name="refresh" size={15} /> Try again</button>
        </div>
      )}
      {item.status === "done" && !item.illustrative && item.clientMs !== undefined && (
        <p className="timing sugg-timing">
          {isLocal ? `Quick answer in ${secs(item.clientMs)}` : `AI answer in ${secs(item.clientMs)}`}
          {!isLocal && s?.timing ? ` · model ${secs(s.timing.modelMs)}` : ""}
          {item.attempts && item.attempts > 1 ? " · after 1 retry" : ""}
        </p>
      )}
    </article>
  );
}
