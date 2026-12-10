// Pay by QR: the member scans the site owner's own GCash, Maya or bank QR, pays the exact amount,
// then sends the reference number from their receipt. Sending it never switches Pro on: the owner
// checks the reference in their own app and approves it at /admin, and only that approval does.
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { AuthSession } from "../lib/auth";
import { pesos } from "../lib/membership";
import { QR_STATUS_LABELS, formatMobile, isValidReference, normalizeReference, type QrMethod } from "../../shared/manual-pay";
import { Icon } from "./ui";
import "./qr-pay.css";

export type QrSubmission = {
  id: string;
  plan_id: string;
  amount_php: number;
  method: string;
  reference_code: string;
  status: "pending" | "approved" | "rejected" | string;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

const planName = (planId: string) => planId === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days";

export function methodLabel(methods: readonly QrMethod[], id: string): string {
  return methods.find((method) => method.id === id)?.label ?? id.toUpperCase();
}

export function QrPay({ session, planId, amountPhp, methods, onClose, onSubmitted }: {
  session: AuthSession;
  planId: string;
  amountPhp: number;
  methods: readonly QrMethod[];
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [methodId, setMethodId] = useState(methods[0]?.id ?? "");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ reference: string; method: string } | null>(null);
  const [numberCopied, setNumberCopied] = useState(false);
  const inFlight = useRef(false);
  const method = methods.find((item) => item.id === methodId) ?? methods[0];
  const cleaned = normalizeReference(reference);
  const referenceOk = isValidReference(cleaned);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !method) return;
    if (!referenceOk) { setError("Type the reference number exactly as your receipt shows it (6 to 32 letters or numbers)."); return; }
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/manual-payment", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ planId, method: method.id, reference: cleaned }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "We couldn't send your reference. Please try again.");
      setSent({ reference: typeof data.reference === "string" ? data.reference : cleaned, method: method.label });
      setReference("");
      onSubmitted();
    } catch (caught) {
      const offline = caught instanceof TypeError;
      setError(offline ? "We couldn't reach the server. Check your internet connection and try again." : caught instanceof Error ? caught.message : "We couldn't send your reference.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  if (!method) return null;
  const imageExt = method.image.split(".").pop() || "png";

  async function copyNumber(number: string) {
    try {
      await navigator.clipboard.writeText(number);
      setNumberCopied(true);
      window.setTimeout(() => setNumberCopied(false), 1800);
    } catch { /* the number stays on screen to copy by hand */ }
  }

  if (sent) {
    return (
      <section className="qr-pay is-sent" aria-labelledby="qr-pay-title">
        <span className="qr-pay-done" aria-hidden="true"><Icon name="check" size={22} /></span>
        <h3 id="qr-pay-title">Reference sent. We'll check it.</h3>
        <p>We received <b>{sent.method}</b> reference <b className="qr-pay-mono">{sent.reference}</b> for {planName(planId)} ({pesos(amountPhp)}).</p>
        <p>Pro switches on as soon as the payment is matched in our {sent.method} account, usually within the day. You'll see it under <b>Profile &amp; payments</b>. Keep your receipt until then.</p>
        <button className="v35-btn v35-btn-ghost" type="button" onClick={onClose}>Done</button>
      </section>
    );
  }

  return (
    <section className="qr-pay" aria-labelledby="qr-pay-title">
      <div className="qr-pay-head">
        <div>
          <small>PAY BY QR</small>
          <h3 id="qr-pay-title">{planName(planId)}: pay exactly {pesos(amountPhp)}</h3>
        </div>
      </div>

      {methods.length > 1 && (
        <div className="qr-pay-methods" role="tablist" aria-label="Pay with">
          {methods.map((item) => (
            <button key={item.id} type="button" role="tab" aria-selected={item.id === method.id} className={item.id === method.id ? "active" : ""} onClick={() => { setMethodId(item.id); setError(""); }}>{item.label}</button>
          ))}
        </div>
      )}

      <div className="qr-pay-body">
        <figure className="qr-pay-code">
          <img src={method.image} alt={`${method.label} QR code for paying InterviewMate AI`} width={240} height={240} loading="lazy" decoding="async" />
          <figcaption>
            <b>{pesos(amountPhp)}</b>
            <a className="qr-pay-save" href={method.image} download={`interviewmate-${method.id}-qr.${imageExt}`}><Icon name="download" size={14} />Save QR image</a>
          </figcaption>
          {(method.accountName || method.accountNumber) && (
            <div className="qr-pay-account">
              {method.accountName && <span>Account name in {method.label}: <b>{method.accountName}</b></span>}
              {method.accountNumber && <span>Or send to {method.label} number <b className="qr-pay-mono">{formatMobile(method.accountNumber)}</b>
                <button type="button" className="qr-pay-copy" onClick={() => copyNumber(method.accountNumber!)} aria-label={`Copy ${method.label} number`}><Icon name={numberCopied ? "check" : "copy"} size={13} />{numberCopied ? "Copied" : "Copy"}</button>
              </span>}
            </div>
          )}
        </figure>

        <ol className="qr-pay-steps">
          <li><b>Scan or upload the QR in {method.label}{method.accountNumber ? ", or send to the number" : ""}.</b> On this phone? Save the QR image, then in your app's QR scanner choose <i>Upload</i> or the gallery icon and pick it.{method.accountName ? <> Check that the name shown is <b className="qr-pay-inline">{method.accountName}</b> before you pay.</> : null}</li>
          <li><b>Pay exactly {pesos(amountPhp)}.</b> A different amount takes longer to match.</li>
          <li><b>Send us the reference number.</b> It's on your receipt. Type it below.</li>
        </ol>
      </div>

      <form className="qr-pay-form" onSubmit={submit} noValidate>
        <label htmlFor="qr-ref">Reference number from your {method.label} receipt</label>
        <input
          id="qr-ref"
          value={reference}
          onChange={(event) => { setReference(event.target.value); if (error) setError(""); }}
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={48}
          placeholder="e.g. 1012 345 678901"
          aria-describedby="qr-ref-hint"
          aria-invalid={error ? true : undefined}
        />
        <small id="qr-ref-hint">{method.referenceHint}</small>
        {error && <p className="qr-pay-error" role="alert">{error}</p>}
        <button className="v35-btn v35-btn-primary" type="submit" disabled={busy || !reference.trim()}>{busy ? "Sending…" : "I've paid, send my reference"}<Icon name="arrow" size={15} /></button>
        <p className="qr-pay-fine">Pro turns on only after we see your payment in our {method.label} account. Sending a reference you didn't pay is never approved.</p>
        <button className="account-text-button qr-pay-cancel" type="button" onClick={onClose}>Choose another plan</button>
      </form>
    </section>
  );
}

/** The member's own QR submissions, newest first. Shown on the Profile & payments tab. */
export function QrSubmissions({ rows, methods }: { rows: QrSubmission[]; methods: readonly QrMethod[] }) {
  if (!rows.length) return null;
  return (
    <ul className="qr-submissions">
      {rows.map((row) => (
        <li key={row.id}>
          <span>
            <b>{planName(row.plan_id)}</b>
            <small>{new Date(row.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} · {methodLabel(methods, row.method)} · <span className="qr-pay-mono">{row.reference_code}</span></small>
            {row.status === "rejected" && row.review_note && <small className="account-fail">{row.review_note}</small>}
          </span>
          <span className={`account-pay-status is-${row.status === "approved" ? "paid" : row.status === "rejected" ? "failed" : "pending"}`}>{QR_STATUS_LABELS[row.status] ?? row.status}</span>
          <strong>{pesos(row.amount_php)}</strong>
        </li>
      ))}
    </ul>
  );
}

/** Loads the member's QR submissions and whether they are the site owner. */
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
        if (!response.ok) throw new Error(typeof data?.error === "string" ? data.error : "QR payments are not available right now.");
        if (stopped) return;
        setRows(Array.isArray(data.payments) ? data.payments : []);
        setIsAdmin(data.isAdmin === true);
      })
      .catch((caught) => {
        if (stopped) return;
        setRows(null);
        setError(caught instanceof Error ? caught.message : "QR payments are not available right now.");
      });
    return () => { stopped = true; };
  }, [session?.access_token, enabled, tick]);

  return { rows, isAdmin, error, reload: () => setTick((value) => value + 1) };
}
