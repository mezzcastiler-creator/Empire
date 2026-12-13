// Pay by GCash QR: the member pays the site owner's own GCash QR in the GCash app, then sends the
// 13-digit Ref. No. from the GCash receipt. Sending it never switches Pro on: the owner finds that
// payment in their own GCash app and approves it at /admin, and only that approval does.
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AuthSession } from "../lib/auth";
import { pesos } from "../lib/membership";
import { GCASH, QR_STATUS_LABELS, REFERENCE_DIGITS, formatReference, normalizeReference, referenceProblem } from "../../shared/manual-pay";
import { Icon } from "./ui";
import "./qr-pay.css";

export type QrSubmission = {
  id: string;
  plan_id: string;
  amount_php: number;
  method: string;
  reference_code: string;
  status: "pending" | "approved" | "rejected" | "refunded" | string;
  review_note: string | null;
  refunded_php?: number | null;
  created_at: string;
  reviewed_at: string | null;
};

const planName = (planId: string) => planId === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days";

/** Payments sent before v3.14 may name Maya or a bank; they are shown as they were. */
const METHOD_NAMES: Record<string, string> = { gcash: "GCash", maya: "Maya", bank: "Bank app" };
export const methodName = (id: string) => METHOD_NAMES[id] ?? id.toUpperCase();

const STATUS_CLASS: Record<string, string> = { approved: "paid", rejected: "failed", refunded: "refunded", pending: "pending" };

export function QrPay({ session, planId, amountPhp, supportEmail, onClose, onSubmitted }: {
  session: AuthSession;
  planId: string;
  amountPhp: number;
  supportEmail: string | null;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const inFlight = useRef(false);
  const digits = normalizeReference(reference).replace(/\D/g, "");
  const imageExt = GCASH.image.split(".").pop() || "png";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const problem = referenceProblem(reference);
    if (problem) { setError(problem); return; }
    const cleaned = normalizeReference(reference);
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/manual-payment", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ planId, method: GCASH.id, reference: cleaned }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "We couldn't send your Ref. No. Please try again.");
      setSent(typeof data.reference === "string" ? data.reference : cleaned);
      setReference("");
      onSubmitted();
    } catch (caught) {
      const offline = caught instanceof TypeError;
      setError(offline ? "We couldn't reach the server. Check your internet connection and try again. Your payment is safe: send the Ref. No. again when you're back online." : caught instanceof Error ? caught.message : "We couldn't send your Ref. No.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <section className="qr-pay is-sent" aria-labelledby="qr-pay-title">
        <span className="qr-pay-done" aria-hidden="true"><Icon name="check" size={22} /></span>
        <h3 id="qr-pay-title">Ref. No. sent. Now we check it.</h3>
        <p>We got GCash Ref. No. <b className="qr-pay-mono">{formatReference(sent)}</b> for {planName(planId)} ({pesos(amountPhp)}). Its status is <b>{QR_STATUS_LABELS.pending}</b>.</p>
        <p>We look for your payment in our GCash by hand and switch Pro on when we find it, usually within the day. Keep this window open or come back later: your membership updates by itself. Keep your GCash receipt until then.</p>
        {supportEmail && <p className="qr-pay-fine">A problem with your payment? Email <a href={`mailto:${supportEmail}`}>{supportEmail}</a> with your Ref. No.</p>}
        <button className="v35-btn v35-btn-ghost" type="button" onClick={onClose}>Done</button>
      </section>
    );
  }

  return (
    <section className="qr-pay" aria-labelledby="qr-pay-title">
      <div className="qr-pay-head">
        <small>PAY WITH GCASH</small>
        <h3 id="qr-pay-title">{planName(planId)}: pay exactly {pesos(amountPhp)}</h3>
      </div>

      <div className="qr-pay-body">
        <figure className="qr-pay-code">
          <img src={GCASH.image} alt={`GCash QR code for paying InterviewMate AI. Recipient: ${GCASH.accountName}`} width={240} height={240} loading="lazy" decoding="async" />
          <figcaption>
            <b>{pesos(amountPhp)}</b>
            <a className="qr-pay-save" href={GCASH.image} download={`interviewmate-gcash-qr.${imageExt}`}><Icon name="download" size={14} />Save QR image</a>
          </figcaption>
          <div className="qr-pay-account">
            <span>GCash shows the name <b className="qr-pay-name">{GCASH.accountName}</b></span>
            <span>If GCash shows any other name, stop and don't pay.</span>
          </div>
        </figure>

        <ol className="qr-pay-steps">
          <li><b>Get the QR into GCash.</b> On a computer: open GCash on your phone, tap <i>QR</i> and scan this screen. On this phone: tap <i>Save QR image</i>, open GCash, tap <i>QR</i>, then choose <i>Upload QR</i> (or the gallery icon) and pick the saved image.</li>
          <li><b>Check the name.</b> Before you pay, GCash shows who gets the money. It must say <b className="qr-pay-inline">{GCASH.accountName}</b>.</li>
          <li><b>Type exactly {pesos(amountPhp)} and pay.</b> Pay from the GCash app, so your receipt has the GCash Ref. No. we look for. A different amount takes longer to match.</li>
          <li><b>Find the Ref. No. on your receipt.</b> It's {REFERENCE_DIGITS} numbers, shown in groups like <span className="qr-pay-mono">1234 567 890123</span>. Closed the receipt? Open the payment again from your GCash transaction history.</li>
          <li><b>Type it below and send it.</b> Your status shows <i>{QR_STATUS_LABELS.pending}</i> until we find the payment in our GCash. Then Pro switches on.</li>
        </ol>
      </div>

      <form className="qr-pay-form" onSubmit={submit} noValidate>
        <label htmlFor="qr-ref">GCash Ref. No. ({REFERENCE_DIGITS} numbers)</label>
        <input
          id="qr-ref"
          value={reference}
          onChange={(event) => { setReference(event.target.value); if (error) setError(""); }}
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          maxLength={24}
          placeholder="1234 567 890123"
          aria-describedby="qr-ref-hint"
          aria-invalid={error ? true : undefined}
        />
        <small id="qr-ref-hint" aria-live="polite">{digits.length === 0 ? "Spaces and dashes are fine. We remove them." : digits.length === REFERENCE_DIGITS ? `${REFERENCE_DIGITS} numbers. Looks right.` : `${digits.length} of ${REFERENCE_DIGITS} numbers`}</small>
        {error && <p className="qr-pay-error" role="alert">{error}</p>}
        <button className="v35-btn v35-btn-primary" type="submit" disabled={busy || !reference.trim()}>{busy ? "Sending…" : `I paid ${pesos(amountPhp)}, send my Ref. No.`}<Icon name="arrow" size={15} /></button>
        <p className="qr-pay-fine">Sending a Ref. No. doesn't switch Pro on by itself. Pro turns on only after we see your payment in our GCash. A Ref. No. that was not paid is never approved. No screenshot needed.{supportEmail ? <> Questions: <a href={`mailto:${supportEmail}`}>{supportEmail}</a>.</> : null}</p>
        <button className="account-text-button qr-pay-cancel" type="button" onClick={onClose}>Choose another plan</button>
      </form>
    </section>
  );
}

/** The member's own GCash payments, newest first. Shown on the Profile & payments tab. */
export function QrSubmissions({ rows }: { rows: QrSubmission[] }) {
  if (!rows.length) return null;
  return (
    <ul className="qr-submissions">
      {rows.map((row) => {
        const refunded = Number(row.refunded_php) || 0;
        return (
          <li key={row.id}>
            <span>
              <b>{planName(row.plan_id)}</b>
              <small>{new Date(row.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} · {methodName(row.method)} · Ref. No. <span className="qr-pay-mono">{formatReference(row.reference_code)}</span></small>
              {row.status === "pending" && <small>We find your payment in our GCash by hand, usually within the day.</small>}
              {row.status === "rejected" && row.review_note && <small className="account-fail">{row.review_note}</small>}
              {refunded > 0 && row.status !== "refunded" && <small>{pesos(refunded)} refunded</small>}
            </span>
            <span className={`account-pay-status is-${STATUS_CLASS[row.status] ?? "pending"}`}>{QR_STATUS_LABELS[row.status] ?? row.status}</span>
            <strong>{pesos(row.amount_php)}</strong>
          </li>
        );
      })}
    </ul>
  );
}

/** Loads the member's GCash payments and whether they are the site owner. */
export function useQrSubmissions(session: AuthSession | null, enabled: boolean) {
  const [rows, setRows] = useState<QrSubmission[] | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!session || !enabled) { setRows(null); setIsAdmin(false); return; }
    let stopped = false;
    setError("");
    fetch("/api/manual-payment", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "Your GCash payments could not be loaded right now.");
        if (stopped) return;
        setRows(Array.isArray(data.payments) ? data.payments : []);
        setIsAdmin(data.isAdmin === true);
      })
      .catch((caught) => {
        if (stopped) return;
        // Keep the last list we had: a failed refresh must not make payments look gone.
        setError(caught instanceof TypeError ? "We couldn't reach the server." : caught instanceof Error ? caught.message : "Your GCash payments could not be loaded right now.");
      });
    return () => { stopped = true; };
  }, [session?.access_token, enabled, tick]);

  return { rows, isAdmin, error, reload: () => setTick((value) => value + 1) };
}
