// /admin: the site owner's list of QR payments to check. The owner looks for each reference number
// and amount in their own GCash, Maya or bank app, then approves (Pro switches on) or rejects.
// The server answers only accounts listed in site_admins, and the database checks that list again.
import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthSession } from "../lib/auth";
import { pesos } from "../lib/membership";
import { QR_METHODS } from "../../shared/manual-pay";
import { methodLabel } from "./QrPay";
import { Icon } from "./ui";
import "./admin-payments.css";

type Filter = "pending" | "approved" | "rejected" | "all";
type AdminRow = {
  id: string;
  created_at: string;
  plan_id: string;
  amount_php: number;
  method: string;
  reference_code: string;
  status: string;
  review_note: string | null;
  reviewed_at: string | null;
  member_email: string | null;
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Not approved" },
  { id: "all", label: "All" },
];

const STATUS_WORDS: Record<string, string> = { pending: "Waiting", approved: "Approved", rejected: "Not approved" };
const when = (iso: string) => new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });

export function AdminPayments({ session, onSignIn }: { session: AuthSession | null; onSignIn: () => void }) {
  const [filter, setFilter] = useState<Filter>("pending");
  const [rows, setRows] = useState<AdminRow[] | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "forbidden" | "error">("loading");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [tick, setTick] = useState(0);
  const token = session?.access_token;

  useEffect(() => {
    if (!token) return;
    let stopped = false;
    setState("loading");
    setError("");
    fetch(`/api/admin-payments?status=${filter}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (stopped) return;
        if (response.status === 403) { setState("forbidden"); return; }
        if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Payments could not be loaded right now.");
        setRows(Array.isArray(data.payments) ? data.payments : []);
        setState("ready");
      })
      .catch((caught) => {
        if (stopped) return;
        setError(caught instanceof TypeError ? "We couldn't reach the server. Check your internet connection." : caught instanceof Error ? caught.message : "Payments could not be loaded right now.");
        setState("error");
      });
    return () => { stopped = true; };
  }, [token, filter, tick]);

  const review = useCallback(async (row: AdminRow, action: "approve" | "reject", note: string) => {
    if (!token) return false;
    setNotice(null);
    try {
      const response = await fetch("/api/admin-payments", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: row.id, action, note: note.trim() || undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "The review could not be saved.");
      setNotice({ kind: "ok", text: `${row.reference_code}: ${data.message ?? "Saved."}` });
      setTick((value) => value + 1);
      return true;
    } catch (caught) {
      setNotice({ kind: "error", text: caught instanceof TypeError ? "We couldn't reach the server. Nothing was changed." : caught instanceof Error ? caught.message : "The review could not be saved." });
      setTick((value) => value + 1);
      return false;
    }
  }, [token]);

  if (!session) {
    return (
      <section className="admin-pay" aria-labelledby="admin-pay-title">
        <h1 id="admin-pay-title">Review QR payments</h1>
        <div className="admin-pay-card admin-pay-gate">
          <Icon name="lock" size={22} />
          <p>Sign in with the site owner's account to see payments waiting for review.</p>
          <button className="v35-btn v35-btn-primary" type="button" onClick={onSignIn}>Sign in<Icon name="arrow" size={15} /></button>
        </div>
      </section>
    );
  }

  if (state === "forbidden") {
    return (
      <section className="admin-pay" aria-labelledby="admin-pay-title">
        <h1 id="admin-pay-title">Review QR payments</h1>
        <div className="admin-pay-card admin-pay-gate">
          <Icon name="shield" size={22} />
          <p>This page is for the site owner. You're signed in as {session.user.email}, which is not an owner account.</p>
        </div>
      </section>
    );
  }

  const pending = filter === "pending";
  return (
    <section className="admin-pay" aria-labelledby="admin-pay-title">
      <div className="admin-pay-head">
        <h1 id="admin-pay-title">Review QR payments</h1>
        <button className="admin-pay-refresh" type="button" onClick={() => setTick((value) => value + 1)} disabled={state === "loading"} aria-label="Refresh the list"><Icon name="refresh" size={16} /></button>
      </div>
      <p className="admin-pay-rule"><Icon name="info" size={16} /><span><b>Before you approve:</b> open your GCash, Maya or bank app and find a payment with this exact reference number and amount. Approving switches Pro on for that member right away.</span></p>

      <div className="admin-pay-filters" role="tablist" aria-label="Show">
        {FILTERS.map((item) => <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} className={filter === item.id ? "active" : ""} onClick={() => { setFilter(item.id); setNotice(null); }}>{item.label}</button>)}
      </div>

      <div aria-live="polite">
        {notice && <p className={`admin-pay-notice is-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</p>}
        {state === "loading" && rows === null && <p className="admin-pay-muted">Loading payments…</p>}
        {state === "error" && <p className="admin-pay-notice is-error">{error} <button className="admin-pay-link" type="button" onClick={() => setTick((value) => value + 1)}>Try again</button></p>}
      </div>

      {rows && state !== "error" && (rows.length === 0
        ? <p className="admin-pay-empty">{pending ? "Nothing waiting. New payments show up here when members send their reference." : "No payments here yet."}</p>
        : <ul className={`admin-pay-list${state === "loading" ? " is-loading" : ""}`}>{rows.map((row) => <PaymentCard key={row.id} row={row} onReview={review} />)}</ul>)}
    </section>
  );
}

function PaymentCard({ row, onReview }: { row: AdminRow; onReview: (row: AdminRow, action: "approve" | "reject", note: string) => Promise<boolean> }) {
  const [armed, setArmed] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const disarm = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(disarm.current), []);

  const approve = async () => {
    if (!armed) {
      setArmed(true);
      window.clearTimeout(disarm.current);
      disarm.current = window.setTimeout(() => setArmed(false), 5000);
      return;
    }
    window.clearTimeout(disarm.current);
    setBusy(true);
    await onReview(row, "approve", "");
    setBusy(false);
    setArmed(false);
  };

  const reject = async () => {
    setBusy(true);
    const ok = await onReview(row, "reject", note);
    setBusy(false);
    if (ok) setRejecting(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(row.reference_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* the reference is on screen to copy by hand */ }
  };

  const pending = row.status === "pending";
  return (
    <li className={`admin-pay-card is-${row.status}`}>
      <div className="admin-pay-top">
        <strong className="admin-pay-amount">{pesos(row.amount_php)}</strong>
        <span className={`admin-pay-chip is-${row.status}`}>{STATUS_WORDS[row.status] ?? row.status}</span>
      </div>
      <dl>
        <div><dt>Reference</dt><dd><span className="admin-pay-ref">{row.reference_code}</span><button type="button" className="admin-pay-copy" onClick={copy} aria-label={`Copy reference ${row.reference_code}`}><Icon name={copied ? "check" : "copy"} size={14} />{copied ? "Copied" : "Copy"}</button></dd></div>
        <div><dt>Paid with</dt><dd>{methodLabel(QR_METHODS, row.method)}</dd></div>
        <div><dt>Plan</dt><dd>{row.plan_id === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days"}</dd></div>
        <div><dt>Member</dt><dd className="admin-pay-email">{row.member_email ?? "Account deleted"}</dd></div>
        <div><dt>Sent</dt><dd>{when(row.created_at)}</dd></div>
        {row.reviewed_at && <div><dt>Reviewed</dt><dd>{when(row.reviewed_at)}</dd></div>}
        {row.review_note && <div><dt>Note</dt><dd>{row.review_note}</dd></div>}
      </dl>
      {pending && !rejecting && (
        <div className="admin-pay-actions">
          <button type="button" className={`admin-pay-approve${armed ? " is-armed" : ""}`} onClick={approve} disabled={busy}>
            <Icon name="check" size={15} />{busy ? "Saving…" : armed ? `Tap again to approve ${pesos(row.amount_php)}` : "Approve"}
          </button>
          <button type="button" className="admin-pay-reject" onClick={() => { setRejecting(true); setArmed(false); }} disabled={busy}>Reject</button>
        </div>
      )}
      {pending && rejecting && (
        <div className="admin-pay-reject-box">
          <label htmlFor={`note-${row.id}`}>Reason the member will see (optional)</label>
          <input id={`note-${row.id}`} value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} placeholder="e.g. No payment with this reference in our GCash." />
          <div className="admin-pay-actions">
            <button type="button" className="admin-pay-reject is-confirm" onClick={reject} disabled={busy}>{busy ? "Saving…" : "Reject this payment"}</button>
            <button type="button" className="admin-pay-link" onClick={() => setRejecting(false)} disabled={busy}>Cancel</button>
          </div>
        </div>
      )}
    </li>
  );
}
