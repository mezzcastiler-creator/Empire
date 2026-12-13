// /admin: the site owner's list of GCash payments to check. The owner finds each Ref. No. and amount
// in their own GCash app, then approves (Pro days are added) or rejects. An approved payment can
// later be marked refunded, which removes only that payment's days.
// The server answers only accounts listed in site_admins, and the database checks that list again.
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { AuthSession } from "../lib/auth";
import { pesos } from "../lib/membership";
import { GCASH, formatReference } from "../../shared/manual-pay";
import { methodName } from "./QrPay";
import { Icon } from "./ui";
import "./admin-payments.css";

type Filter = "pending" | "approved" | "rejected" | "refunded" | "all";
export type AdminRow = {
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
  refunded_php?: number | null;
  days_bought?: number | null;
  days_removed?: number | null;
  access_starts_at?: string | null;
  access_ends_at?: string | null;
  own_payment?: boolean | null;
};
type Review = { action: "approve" | "reject"; note?: string } | { action: "refund"; requestId: string; refundPhp: number; removeDays: number; note?: string };

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "Waiting" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Not approved" },
  { id: "refunded", label: "Refunded" },
  { id: "all", label: "All" },
];

const STATUS_WORDS: Record<string, string> = { pending: "Waiting", approved: "Approved", rejected: "Not approved", refunded: "Refunded" };
const when = (iso: string) => new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { dateStyle: "medium" });

export function AdminPayments({ session, onSignIn }: { session: AuthSession | null; onSignIn: () => void }) {
  const [filter, setFilter] = useState<Filter>("pending");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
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
    const params = new URLSearchParams({ status: filter });
    if (query) params.set("q", query);
    fetch(`/api/admin-payments?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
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
  }, [token, filter, query, tick]);

  const review = useCallback(async (row: AdminRow, change: Review) => {
    if (!token) return false;
    setNotice(null);
    try {
      const response = await fetch("/api/admin-payments", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: row.id, ...change, note: change.note?.trim() || undefined }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "The change could not be saved.");
      setNotice({ kind: "ok", text: `Ref. No. ${formatReference(row.reference_code)}: ${data.message ?? "Saved."}` });
      setTick((value) => value + 1);
      return true;
    } catch (caught) {
      setNotice({ kind: "error", text: `Ref. No. ${formatReference(row.reference_code)}: ${caught instanceof TypeError ? "We couldn't reach the server. Nothing was changed." : caught instanceof Error ? caught.message : "The change could not be saved."}` });
      setTick((value) => value + 1);
      return false;
    }
  }, [token]);

  function runSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(null);
    setQuery(search.replace(/[^A-Za-z0-9@._+\s-]/g, "").trim().slice(0, 80));
  }

  if (!session) {
    return (
      <main className="admin-pay" aria-labelledby="admin-pay-title">
        <h1 id="admin-pay-title">Review GCash payments</h1>
        <div className="admin-pay-card admin-pay-gate">
          <Icon name="lock" size={22} />
          <p>Sign in with the site owner's account to see payments waiting for review.</p>
          <button className="v35-btn v35-btn-primary" type="button" onClick={onSignIn}>Sign in<Icon name="arrow" size={15} /></button>
        </div>
      </main>
    );
  }

  if (state === "forbidden") {
    return (
      <main className="admin-pay" aria-labelledby="admin-pay-title">
        <h1 id="admin-pay-title">Review GCash payments</h1>
        <div className="admin-pay-card admin-pay-gate">
          <Icon name="shield" size={22} />
          <p>This page is for the site owner. You're signed in as {session.user.email}, which is not an owner account.</p>
          <p className="admin-pay-small">Owner accounts are added in the database, never from the website. See docs/QR-PAYMENTS.md, "Make yourself the owner".</p>
        </div>
      </main>
    );
  }

  const pending = filter === "pending";
  return (
    <main className="admin-pay" aria-labelledby="admin-pay-title">
      <div className="admin-pay-head">
        <h1 id="admin-pay-title">Review GCash payments</h1>
        <button className="admin-pay-refresh" type="button" onClick={() => setTick((value) => value + 1)} disabled={state === "loading"} aria-label="Refresh the list"><Icon name="refresh" size={16} /></button>
      </div>
      <p className="admin-pay-rule"><Icon name="info" size={16} /><span><b>Before you approve:</b> open your GCash app (account <b>{GCASH.accountName}</b>), go to your transaction history and find a received payment with this exact Ref. No. and amount. Approving adds Pro days to that member right away.</span></p>

      <form className="admin-pay-search" role="search" onSubmit={runSearch}>
        <label htmlFor="admin-search" className="admin-pay-sr">Search by Ref. No. or email</label>
        <input id="admin-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ref. No. or member email" autoComplete="off" spellCheck={false} maxLength={80} />
        <button type="submit" className="admin-pay-search-go">Search</button>
        {query && <button type="button" className="admin-pay-link" onClick={() => { setSearch(""); setQuery(""); }}>Clear</button>}
      </form>

      <div className="admin-pay-filters" role="tablist" aria-label="Show">
        {FILTERS.map((item) => <button key={item.id} type="button" role="tab" aria-selected={filter === item.id} className={filter === item.id ? "active" : ""} onClick={() => { setFilter(item.id); setNotice(null); }}>{item.label}</button>)}
      </div>

      <div aria-live="polite">
        {notice && <p className={`admin-pay-notice is-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</p>}
        {state === "loading" && rows === null && <p className="admin-pay-muted">Loading payments…</p>}
        {state === "error" && <p className="admin-pay-notice is-error">{error} <button className="admin-pay-link" type="button" onClick={() => setTick((value) => value + 1)}>Try again</button></p>}
        {query && state === "ready" && <p className="admin-pay-small">Showing results for "{query}".</p>}
      </div>

      {rows && state !== "error" && (rows.length === 0
        ? <p className="admin-pay-empty">{query ? "No payment matches that search in this list. Try All." : pending ? "Nothing waiting. New payments show up here when members send their Ref. No." : "No payments here yet."}</p>
        : <ul className={`admin-pay-list${state === "loading" ? " is-loading" : ""}`}>{rows.map((row) => <PaymentCard key={row.id} row={row} onReview={review} />)}</ul>)}
    </main>
  );
}

export function PaymentCard({ row, onReview }: { row: AdminRow; onReview: (row: AdminRow, change: Review) => Promise<boolean> }) {
  const [mode, setMode] = useState<"idle" | "approve" | "reject" | "refund">("idle");
  const [checked, setChecked] = useState({ reference: false, amount: false });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const left = row.amount_php - (Number(row.refunded_php) || 0);
  const daysLeft = Math.max(0, (Number(row.days_bought) || 0) - (Number(row.days_removed) || 0));
  const [refundPhp, setRefundPhp] = useState(String(left));
  const [removeDays, setRemoveDays] = useState("0");
  // One id per refund the owner is recording, so a double tap or a retry is saved only once.
  const refundId = useRef<string | null>(null);

  const reset = () => { setMode("idle"); setChecked({ reference: false, amount: false }); setNote(""); refundId.current = null; };

  const run = async (change: Review) => {
    setBusy(true);
    const ok = await onReview(row, change);
    setBusy(false);
    if (ok) reset();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(row.reference_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch { /* the reference is on screen to copy by hand */ }
  };

  const refundAmount = Number(refundPhp);
  const refundDays = Number(removeDays);
  const fullRefund = refundAmount === left;
  const refundOk = Number.isSafeInteger(refundAmount) && refundAmount >= 1 && refundAmount <= left && (refundAmount === left || (Number.isSafeInteger(refundDays) && refundDays >= 0 && refundDays <= daysLeft));

  const isPending = row.status === "pending";
  // Payments approved before v3.14 have no days of their own to remove (docs/QR-PAYMENTS.md, "Refunds").
  const tracked = row.days_bought !== null && row.days_bought !== undefined;
  const canRefund = row.status === "approved" && left > 0 && tracked;
  return (
    <li className={`admin-pay-card is-${row.status}`}>
      <div className="admin-pay-top">
        <strong className="admin-pay-amount">{pesos(row.amount_php)}</strong>
        <span className={`admin-pay-chip is-${row.status}`}>{STATUS_WORDS[row.status] ?? row.status}</span>
      </div>
      <dl>
        <div><dt>Ref. No.</dt><dd><span className="admin-pay-ref">{formatReference(row.reference_code)}</span><button type="button" className="admin-pay-copy" onClick={copy} aria-label={`Copy Ref. No. ${row.reference_code}`}><Icon name={copied ? "check" : "copy"} size={14} />{copied ? "Copied" : "Copy"}</button></dd></div>
        {row.method !== "gcash" && <div><dt>Paid with</dt><dd>{methodName(row.method)} (sent before v3.14)</dd></div>}
        <div><dt>Plan</dt><dd>{row.plan_id === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days"}</dd></div>
        <div><dt>Member</dt><dd className="admin-pay-email">{row.member_email ?? "Account deleted"}{row.own_payment ? " (you)" : ""}</dd></div>
        <div><dt>Sent</dt><dd>{when(row.created_at)}</dd></div>
        {row.reviewed_at && <div><dt>Reviewed</dt><dd>{when(row.reviewed_at)}</dd></div>}
        {row.access_starts_at && row.access_ends_at && <div><dt>Pro days</dt><dd>{daysLeft > 0 ? `${daysLeft} days, ${day(row.access_starts_at)} to ${day(row.access_ends_at)}` : "None left from this payment"}</dd></div>}
        {(Number(row.refunded_php) || 0) > 0 && <div><dt>Refunded</dt><dd>{pesos(Number(row.refunded_php))}{row.status !== "refunded" ? ` of ${pesos(row.amount_php)}` : ""}</dd></div>}
        {row.review_note && <div><dt>Note</dt><dd>{row.review_note}</dd></div>}
      </dl>

      {isPending && mode === "idle" && (
        <div className="admin-pay-actions">
          <button type="button" className="admin-pay-approve" onClick={() => setMode("approve")} disabled={busy || Boolean(row.own_payment)}><Icon name="check" size={15} />Approve…</button>
          <button type="button" className="admin-pay-reject" onClick={() => setMode("reject")} disabled={busy}>Reject…</button>
        </div>
      )}
      {isPending && row.own_payment && mode === "idle" && <p className="admin-pay-small">This is your own account, so you can't approve it. Test with a second account.</p>}

      {isPending && mode === "approve" && (
        <div className="admin-pay-box">
          <p className="admin-pay-box-title">Confirm in your GCash app first</p>
          <label className="admin-pay-check"><input type="checkbox" checked={checked.reference} onChange={(event) => setChecked((value) => ({ ...value, reference: event.target.checked }))} /> I found Ref. No. <b className="admin-pay-ref">{formatReference(row.reference_code)}</b> in my GCash</label>
          <label className="admin-pay-check"><input type="checkbox" checked={checked.amount} onChange={(event) => setChecked((value) => ({ ...value, amount: event.target.checked }))} /> I received exactly <b>{pesos(row.amount_php)}</b></label>
          <div className="admin-pay-actions">
            <button type="button" className="admin-pay-approve" onClick={() => run({ action: "approve" })} disabled={busy || !checked.reference || !checked.amount}><Icon name="check" size={15} />{busy ? "Saving…" : `Approve and add ${row.plan_id === "pro-annual" ? 365 : 30} days`}</button>
            <button type="button" className="admin-pay-link" onClick={reset} disabled={busy}>Cancel</button>
          </div>
          <p className="admin-pay-small">Amount different or not found? Don't approve. Reject it with a reason, or wait and check again later.</p>
        </div>
      )}

      {isPending && mode === "reject" && (
        <div className="admin-pay-box">
          <label htmlFor={`note-${row.id}`}>Reason the member will see (optional)</label>
          <input id={`note-${row.id}`} value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} placeholder="e.g. We couldn't find this Ref. No. in our GCash" />
          <div className="admin-pay-actions">
            <button type="button" className="admin-pay-reject is-confirm" onClick={() => run({ action: "reject", note })} disabled={busy}>{busy ? "Saving…" : "Reject this payment"}</button>
            <button type="button" className="admin-pay-link" onClick={reset} disabled={busy}>Cancel</button>
          </div>
        </div>
      )}

      {row.status === "approved" && !tracked && <p className="admin-pay-small">Approved before v3.14, so this payment's days can't be removed on their own here. To record a refund, see docs/QR-PAYMENTS.md, "Refunds".</p>}
      {canRefund && mode === "idle" && <div className="admin-pay-actions"><button type="button" className="admin-pay-ghost" onClick={() => { setRefundPhp(String(left)); setRemoveDays("0"); setMode("refund"); }}>Record a refund…</button></div>}

      {canRefund && mode === "refund" && (
        <form className="admin-pay-box" onSubmit={(event) => {
          event.preventDefault();
          if (!refundOk) return;
          refundId.current ??= window.crypto.randomUUID();
          void run({ action: "refund", requestId: refundId.current, refundPhp: refundAmount, removeDays: fullRefund ? 0 : refundDays, note });
        }}>
          <p className="admin-pay-box-title">Record a refund you already sent</p>
          <p className="admin-pay-small">Send the money back from your own GCash first. This only records it. Only this payment's days are removed: the member keeps days from their other payments.</p>
          <label htmlFor={`refund-${row.id}`}>Amount you sent back (up to {pesos(left)})</label>
          <input id={`refund-${row.id}`} inputMode="numeric" value={refundPhp} onChange={(event) => { setRefundPhp(event.target.value.replace(/\D/g, "")); refundId.current = null; }} />
          {fullRefund
            ? <p className="admin-pay-small">Full refund: all {daysLeft} days left from this payment are removed.</p>
            : <>
              <label htmlFor={`days-${row.id}`}>Pro days to remove (0 to {daysLeft})</label>
              <input id={`days-${row.id}`} inputMode="numeric" value={removeDays} onChange={(event) => { setRemoveDays(event.target.value.replace(/\D/g, "")); refundId.current = null; }} />
              <p className="admin-pay-small">How many days a partial refund removes is your decision. Our Refunds page doesn't set a rule yet.</p>
            </>}
          <label htmlFor={`rnote-${row.id}`}>Note (optional, the member can see it)</label>
          <input id={`rnote-${row.id}`} value={note} onChange={(event) => setNote(event.target.value)} maxLength={200} placeholder="e.g. Refunded by GCash on 12 Dec, Ref. No. …" />
          <div className="admin-pay-actions">
            <button type="submit" className="admin-pay-reject is-confirm" disabled={busy || !refundOk}>{busy ? "Saving…" : `Record ${Number.isSafeInteger(refundAmount) && refundAmount > 0 ? pesos(refundAmount) : ""} refund`}</button>
            <button type="button" className="admin-pay-link" onClick={reset} disabled={busy}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  );
}
