import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  DELETE_CONFIRMATION, authConfigured, checkPassword, deleteAccount, referralCode, registerAccount, requestPasswordReset,
  resendVerification, setNewPassword, signInAccount, signOutAccount, updateProfileName, type AuthSession, type PasswordStrength,
} from "../lib/auth";
import { PLAN_CARDS, RENEWAL_NOTE, annualSavingsLine, pesos } from "../lib/membership";
import { useSiteInfo } from "../lib/siteInfo";
import { announceMembershipChange } from "../lib/useProAccess";
import { formatReference } from "../../shared/manual-pay";
import { QrPay, QrSubmissions, useQrSubmissions } from "./QrPay";
import { useModalDialog } from "../lib/useModalDialog";
import { Icon } from "./ui";

export type AccountTab = "signin" | "register" | "forgot" | "reset" | "plans" | "profile";
export type AccountNotice = { kind: "error" | "ok" | "info"; text: string };
type BillingState = { status: "active" | "inactive"; plan_id?: string; current_period_end?: string } | null;
/** A card or e-wallet payment made through the old checkout, before v3.14. Kept as history. */
type PaymentRow = { reference_number: string; plan_id: string; amount_php: number; status: string; payment_method: string | null; failure_message: string | null; created_at: string };

const STATUS_LABEL: Record<string, string> = {
  pending: "Not completed",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
  partially_refunded: "Partly refunded",
  not_completed: "Not completed",
};

/** How the old checkout named payment methods. Only for showing history. */
const OLD_METHODS: Record<string, string> = {
  qrph: "QR Ph", gcash: "GCash", paymaya: "Maya", card: "Card", grab_pay: "GrabPay", shopeepay: "ShopeePay", dob: "Online banking", brankas: "Bank transfer", billease: "BillEase",
};

/** While a GCash payment waits for the owner's check, ask again this often (and whenever the tab comes back). */
const PENDING_CHECK_MS = 30_000;
const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { dateStyle: "long" });

function nameOf(session: AuthSession): string {
  return (session.user.user_metadata?.full_name as string | undefined) || "";
}

export function AccountCenter({ session, onSessionChange, onClose, initialTab = "signin", initialNotice = null, onComparePlans, onAdmin }: {
  session: AuthSession | null;
  onSessionChange: (session: AuthSession | null) => void;
  onClose: () => void;
  initialTab?: AccountTab;
  initialNotice?: AccountNotice | null;
  onComparePlans?: () => void;
  /** Opens the owner's payment review page. Shown only to site admins. */
  onAdmin?: () => void;
}) {
  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<AccountNotice | null>(initialNotice);
  const [showResend, setShowResend] = useState(false);
  const [billing, setBilling] = useState<BillingState>(null);
  const [billingLoading, setBillingLoading] = useState(false);
  // Set when /api/billing-status could not answer. Then we say so, instead of showing "Free".
  const [billingError, setBillingError] = useState("");
  const site = useSiteInfo();
  const prices = site.prices;
  const [qrPlan, setQrPlan] = useState<string | null>(null);
  const qrPanel = useRef<HTMLDivElement>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [history, setHistory] = useState<PaymentRow[] | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [profileName, setProfileName] = useState(session ? nameOf(session) : "");
  const [deleteText, setDeleteText] = useState("");
  const configured = authConfigured();
  const code = useMemo(() => session ? referralCode(session.user.id) : "", [session]);
  const isPro = billing?.status === "active";
  const payReady = site.payReady;
  const qr = useQrSubmissions(session, configured);
  const pendingQr = qr.rows?.filter((row) => row.status === "pending") ?? [];
  const seenPending = useRef<Map<string, string> | null>(null);

  useEffect(() => { if (session) setProfileName(nameOf(session)); }, [session?.user.id]);

  async function refreshBilling(quiet = false) {
    if (!session || !configured) return;
    if (!quiet) setBillingLoading(true);
    try {
      const response = await fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Your membership could not be checked right now.");
      setBilling(data as BillingState);
      setBillingError("");
    } catch (error) {
      // Keep whatever we knew before. Never fall back to "Free" just because the check failed.
      setBillingError(error instanceof TypeError ? "We couldn't reach the server to check your membership." : error instanceof Error ? error.message : "Your membership could not be checked right now.");
    } finally {
      if (!quiet) setBillingLoading(false);
    }
  }

  async function loadHistory() {
    if (!session) return;
    setHistoryError("");
    try {
      const response = await fetch("/api/billing-history", { headers: { Authorization: `Bearer ${session.access_token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Payment history is not available.");
      setHistory(Array.isArray(data.payments) ? data.payments : []);
    } catch (error) {
      setHistory(null);
      setHistoryError(error instanceof Error ? error.message : "Payment history is not available.");
    }
  }

  useEffect(() => {
    setBillingError("");
    if (session && configured) void refreshBilling();
    else setBilling(null);
  }, [session?.access_token, configured]);

  // While a GCash payment waits for the owner's check, look again every 30 seconds and whenever
  // this tab comes back into view, so an approval shows up without reloading the page.
  const hasPending = pendingQr.length > 0;
  useEffect(() => {
    if (!hasPending || !session) return;
    const check = () => { if (document.visibilityState === "visible") qr.reload(); };
    const timer = window.setInterval(check, PENDING_CHECK_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); };
  }, [hasPending, session?.access_token]);

  // When a payment we saw waiting is now approved or not approved, say so and refresh membership.
  useEffect(() => {
    if (!qr.rows) return;
    const before = seenPending.current;
    seenPending.current = new Map(qr.rows.filter((row) => row.status === "pending").map((row) => [row.id, row.reference_code]));
    if (!before) return;
    const decided = qr.rows.filter((row) => before.has(row.id) && row.status !== "pending");
    if (!decided.length) return;
    const approved = decided.find((row) => row.status === "approved");
    const rejected = decided.find((row) => row.status === "rejected");
    if (approved) {
      setNotice({ kind: "ok", text: `Your GCash payment (Ref. No. ${formatReference(approved.reference_code)}) was approved. Pro is on.` });
    } else if (rejected) {
      setNotice({ kind: "error", text: `Your GCash payment (Ref. No. ${formatReference(rejected.reference_code)}) was not approved.${rejected.review_note ? ` ${rejected.review_note}` : ""}${site.supportEmail ? ` Questions: ${site.supportEmail}` : ""}` });
    }
    void refreshBilling(true);
    announceMembershipChange();
  }, [qr.rows]);

  useEffect(() => { if (tab === "profile" && session) { void loadHistory(); qr.reload(); } }, [tab, session?.access_token]);

  // Bring the QR panel into view when a plan is picked, so phone users see it under the cards.
  useEffect(() => { if (qrPlan) qrPanel.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [qrPlan]);

  function go(next: AccountTab) {
    setTab(next);
    setNotice(null);
    setShowResend(false);
  }

  // A second tap before the button re-renders as disabled must not send a second request.
  const inFlight = useRef(false);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    if ((tab === "register" || tab === "reset") && password !== confirmPassword) {
      setNotice({ kind: "error", text: "Your passwords do not match. Please check them and try again." });
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setNotice(null);
    try {
      if (tab === "register") {
        const referredBy = new URLSearchParams(window.location.search).get("ref") ?? undefined;
        const result = await registerAccount(email, password, fullName, referredBy);
        if (result.session) {
          onSessionChange(result.session);
          setTab("plans");
          setNotice({ kind: "ok", text: "Your account is ready." });
        } else {
          setTab("signin");
          setShowResend(true);
          setNotice({ kind: "info", text: `We sent a confirmation link to ${email.trim()}. Open it on this device, then you'll be signed in automatically.` });
        }
      } else if (tab === "forgot") {
        await requestPasswordReset(email);
        setNotice({ kind: "ok", text: "If that email has an account, a reset link is on its way. Check your inbox and spam folder." });
      } else if (tab === "reset") {
        if (!session) throw new Error("Open the reset link from your email again.");
        const next = await setNewPassword(session, password);
        onSessionChange(next);
        setTab("profile");
        setNotice({ kind: "ok", text: "Your new password is saved. You're signed in." });
      } else {
        const next = await signInAccount(email, password);
        onSessionChange(next);
        setTab("plans");
        setNotice({ kind: "ok", text: "You're signed in." });
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : "Unable to complete that account request.";
      setNotice({ kind: "error", text });
      if (/confirm/i.test(text)) setShowResend(true);
      if (/already exists/i.test(text)) setTab("signin");
    } finally {
      inFlight.current = false;
      setBusy(false);
      setPassword("");
      setConfirmPassword("");
    }
  }

  async function resend() {
    if (!email.trim()) { setNotice({ kind: "error", text: "Enter your email address first." }); return; }
    setBusy(true);
    try {
      await resendVerification(email);
      setNotice({ kind: "ok", text: "A new confirmation link is on its way." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not resend the link." });
    } finally {
      setBusy(false);
    }
  }

  function choosePlan(planId: string) {
    if (!session) {
      go("register");
      setNotice({ kind: "info", text: "Create your free account or sign in first, so your Pro access is linked to you." });
      return;
    }
    setNotice(null);
    setQrPlan(planId);
  }

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setBusy(true);
    try {
      onSessionChange(await updateProfileName(session, profileName));
      setNotice({ kind: "ok", text: "Your name is saved." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not save your name." });
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    setBusy(true);
    try {
      await deleteAccount(session, deleteText);
      onSessionChange(null);
      setTab("signin");
      setDeleteText("");
      setNotice({ kind: "ok", text: "Your account and saved membership data were deleted. Notes and tools saved on this device stay here until you clear them." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not delete the account." });
    } finally {
      setBusy(false);
    }
  }

  async function inviteFriends() {
    if (!session) return;
    const url = `${window.location.origin}/?ref=${code}`;
    try {
      if (navigator.share) await navigator.share({ title: "Join InterviewMate AI", text: "Learn VA skills, practise real workflows, and prepare for your first client.", url });
      else {
        await navigator.clipboard.writeText(url);
        setInviteCopied(true);
        window.setTimeout(() => setInviteCopied(false), 1800);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setNotice({ kind: "error", text: "Sharing was blocked by this browser. Copy the invite link manually." });
    }
  }

  async function logout() {
    await signOutAccount(session);
    onSessionChange(null);
    setBilling(null);
    setBillingError("");
    go("signin");
    setNotice({ kind: "ok", text: "You have signed out." });
  }

  // Focus moves into the window, Tab stays inside, Escape closes, and focus returns to the account button.
  const dialogRef = useRef<HTMLElement>(null);
  useModalDialog(dialogRef, onClose, ".account-link, .mobile-account-button");

  const planButtonLabel = (planId: string, action: string) => !site.loaded ? "Checking…" : !payReady ? "Payments open soon" : isPro ? `Renew: add ${planId === "pro-annual" ? 365 : 30} days` : action;
  const priceFor = (id: string) => id === "pro-monthly" ? prices.monthly : id === "pro-annual" ? prices.annual : 0;
  const heading = tab === "reset" ? "Choose a new password." : tab === "forgot" ? "Reset your password." : session ? (tab === "profile" ? "Your profile." : "Welcome to your studio.") : tab === "register" ? "Create your account." : tab === "plans" ? "Choose your next step." : "Your next chapter starts here.";
  const showAuthForms = (!session && (tab === "signin" || tab === "register" || tab === "forgot")) || (tab === "reset" && session);

  return (
    <div className="account-overlay" role="presentation" data-lenis-prevent onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} className="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title" tabIndex={-1}>
        <button className="account-close" type="button" aria-label="Close account window" onClick={onClose}><Icon name="x" size={18} /></button>
        <div className="account-modal-head">
          <span className="account-brand-mark" aria-hidden="true">IM</span>
          <p className="v35-kicker"><span /> Your career studio account</p>
          <h2 id="account-title">{heading}</h2>
          <p>{session ? "Your membership, profile and payments in one place." : "Save your learning journey and keep your membership in one place."}</p>
        </div>

        {notice && <div className={`account-notice ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}{showResend && <button className="account-text-button" type="button" onClick={resend} disabled={busy}>Resend confirmation email</button>}</div>}

        {showAuthForms && (
          <>
            {tab !== "reset" && tab !== "forgot" && <div className="account-tabs" role="tablist"><button role="tab" aria-selected={tab === "signin"} className={tab === "signin" ? "active" : ""} onClick={() => go("signin")}>Sign in</button><button role="tab" aria-selected={tab === "register"} className={tab === "register" ? "active" : ""} onClick={() => go("register")}>Create account</button></div>}
            {!configured ? <NotOpenYet /> : <form className="account-form" onSubmit={submitAuth}>
              {tab === "register" && <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" placeholder="Your name" required maxLength={80} /></label>}
              {tab !== "reset" && <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>}
              {tab !== "forgot" && <label>{tab === "reset" ? "New password" : "Password"}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={tab === "signin" ? "current-password" : "new-password"} placeholder={tab === "signin" ? "Your password" : "8+ characters, letters and numbers"} minLength={tab === "signin" ? 6 : 8} required /></label>}
              {(tab === "register" || tab === "reset") && password && <PasswordMeter strength={checkPassword(password, email || session?.user.email || "")} />}
              {(tab === "register" || tab === "reset") && <label>Confirm password<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Enter it again" minLength={8} required aria-describedby={confirmPassword && confirmPassword !== password ? "pw-mismatch" : undefined} /></label>}
              {(tab === "register" || tab === "reset") && confirmPassword && confirmPassword !== password && <small id="pw-mismatch" className="account-field-hint is-bad">The two passwords are not the same yet.</small>}
              <button className="v35-btn v35-btn-primary account-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : tab === "register" ? "Create my free account" : tab === "forgot" ? "Email me a reset link" : tab === "reset" ? "Save new password" : "Sign in securely"}<Icon name="arrow" size={16} /></button>
              {tab === "signin" && <button type="button" className="account-text-button" onClick={() => go("forgot")}>Forgot your password?</button>}
              {tab === "forgot" && <button type="button" className="account-text-button" onClick={() => go("signin")}>Back to sign in</button>}
            </form>}
            {tab === "register" && configured && <p className="account-legal">If we email you a confirmation link, open it to finish. Never upload private client data to practice exercises.</p>}
          </>
        )}

        {session && tab !== "reset" && (
          <div className="account-signed-in">
            {qr.isAdmin && onAdmin && <button className="account-admin-link" type="button" onClick={() => { onClose(); onAdmin(); }}><Icon name="shield" size={16} /><span><b>Review GCash payments</b><small>Only you see this, as the site owner.</small></span><Icon name="arrow" size={15} /></button>}
            <div className="account-user-row"><span className="account-avatar" aria-hidden="true">{nameOf(session).slice(0, 1).toUpperCase() || session.user.email?.slice(0, 1).toUpperCase() || "U"}</span><span><b>{nameOf(session) || "Your account"}</b><small>{session.user.email}</small></span><span className="account-status-chip">Signed in</span></div>
            <div className="account-membership-status">
              <span className="membership-orbit" aria-hidden="true">✦</span>
              <div aria-live="polite"><small>Your membership</small>
                {billingLoading && !billing ? <><b>Checking access…</b><span>One moment.</span></>
                  : billingError && !billing ? <><b>We couldn't check your membership</b><span>{billingError} Any paid days you have are not affected. <button className="account-text-button inline" type="button" onClick={() => refreshBilling()}>Check again</button></span></>
                  : <><b>{isPro ? (billing?.plan_id === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days") : "Free Studio"}</b>
                    <span>{isPro && billing?.current_period_end ? `Access until ${longDate(billing.current_period_end)}. Nothing renews automatically: pay again any time to add days.` : billing?.current_period_end ? `Your Pro access ended on ${longDate(billing.current_period_end)}.` : pendingQr.length ? "Your GCash payment is waiting for our check. Pro switches on when we approve it." : "Upgrade whenever you're ready."}
                      {billingError && <> <button className="account-text-button inline" type="button" onClick={() => refreshBilling()}>Check again</button></>}</span></>}
              </div>
              <span className={`account-state-dot ${isPro ? "active" : ""}`} />
            </div>
            <div className="account-tabs account-tabs-signed" role="tablist">
              <button role="tab" aria-selected={tab !== "profile"} className={tab !== "profile" ? "active" : ""} onClick={() => go("plans")}>Membership</button>
              <button role="tab" aria-selected={tab === "profile"} className={tab === "profile" ? "active" : ""} onClick={() => go("profile")}>Profile & payments</button>
            </div>
          </div>
        )}

        {session && tab === "profile" && (
          <div className="account-profile">
            <form className="account-form account-form-inline" onSubmit={saveName}>
              <label>Display name<input value={profileName} onChange={(event) => setProfileName(event.target.value)} maxLength={80} autoComplete="name" required /></label>
              <button className="v35-btn v35-btn-ghost" type="submit" disabled={busy || profileName.trim() === nameOf(session)}>Save name</button>
            </form>
            <section className="account-history" aria-labelledby="history-title">
              <div className="account-history-head">
                <h3 id="history-title">Payment history</h3>
                <button className="account-text-button" type="button" onClick={() => { qr.reload(); void loadHistory(); void refreshBilling(true); }}>Check again</button>
              </div>
              {qr.error && <p className="account-muted" role="status">{qr.error} {qr.rows ? "Showing what we loaded before." : ""}</p>}
              {qr.rows && <QrSubmissions rows={qr.rows} />}
              {qr.rows && !qr.rows.length && !history?.length && <p className="account-muted">No payments yet.</p>}
              {history && history.length > 0 && <>
                <h4 className="account-history-sub">Earlier card and e-wallet payments</h4>
                <ul>{history.map((row) => <li key={row.reference_number}>
                  <span><b>{row.plan_id === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days"}</b><small>{new Date(row.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} · {row.reference_number}{row.payment_method ? ` · ${OLD_METHODS[row.payment_method] ?? row.payment_method}` : ""}</small>{row.failure_message && <small className="account-fail">{row.failure_message}</small>}</span>
                  <span className={`account-pay-status is-${row.status}`}>{STATUS_LABEL[row.status] ?? row.status}</span>
                  <strong>{pesos(row.amount_php)}</strong>
                </li>)}</ul>
              </>}
              {historyError && !qr.rows && <p className="account-muted">{historyError}</p>}
              {site.supportEmail && <p className="account-muted">Questions about a payment or a refund? Email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a> with your GCash Ref. No.</p>}
            </section>
            <div className="account-invite-card"><div><small>Invite a friend</small><b>Learn together.</b><span>Your invite code: <strong>{code}</strong></span></div><button onClick={inviteFriends}>{inviteCopied ? "Copied!" : "Share invite"}<Icon name="arrow" size={15} /></button></div>
            <button className="account-logout" onClick={logout}>Sign out</button>
            <details className="account-danger">
              <summary>Delete my account</summary>
              <p>This permanently deletes your login, profile, membership and cloud progress. Paid days left on Pro are lost and are not refunded automatically. Payment amounts stay in our records without your name, for accounting. Tools and notes saved on this device are not touched.</p>
              <form onSubmit={removeAccount}>
                <label>Type <b>{DELETE_CONFIRMATION}</b> to confirm<input value={deleteText} onChange={(event) => setDeleteText(event.target.value)} autoComplete="off" /></label>
                <button className="account-delete-button" type="submit" disabled={busy || deleteText !== DELETE_CONFIRMATION}>Delete permanently</button>
              </form>
            </details>
          </div>
        )}

        {(tab === "plans" || (session && tab !== "profile" && tab !== "reset")) && (
          <div className="account-plans">
            <div className="account-plans-heading"><small>MEMBERSHIP</small><h3>Free to start. Pro when you're ready.</h3><p>Pay once with GCash. We check each payment by hand and switch Pro on when we find it, usually within the day. Nothing renews automatically.{onComparePlans && <> <button className="account-text-button inline" onClick={() => { onClose(); onComparePlans(); }}>Compare Free and Pro</button></>}</p></div>
            <div className="account-plan-grid">
              {PLAN_CARDS.map((plan) => <article className={`account-plan${plan.id === "pro-monthly" ? " featured" : ""}`} key={plan.id}>
                <h4>{plan.name}</h4><p>{plan.description}</p><div className="account-plan-price">{pesos(priceFor(plan.id))}<small>{plan.cadence}</small></div>
                {plan.id === "pro-annual" && annualSavingsLine(prices) && <small className="account-plan-save">{annualSavingsLine(prices)}</small>}
                <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" size={14} />{feature}</li>)}</ul>
                {plan.id === "free" ? <button className="account-plan-button free-plan" onClick={onClose}>{plan.action}</button> : <button className="account-plan-button" aria-pressed={qrPlan === plan.id} disabled={!site.loaded || !payReady} onClick={() => choosePlan(plan.id)}>{planButtonLabel(plan.id, plan.action)}<Icon name="arrow" size={14} /></button>}
              </article>)}
            </div>
            {pendingQr.length > 0 && <div className="account-notice info" role="status">Your {pendingQr.length === 1 ? "payment" : `${pendingQr.length} payments`} (Ref. No. {pendingQr.map((row) => formatReference(row.reference_code)).join(", ")}) {pendingQr.length === 1 ? "is" : "are"} waiting for our check. Pro switches on as soon as we approve {pendingQr.length === 1 ? "it" : "them"}. This window checks again by itself. <button className="account-text-button inline" type="button" onClick={() => { qr.reload(); void refreshBilling(true); }}>Check now</button></div>}
            {session && qrPlan && payReady && <div ref={qrPanel}><QrPay key={qrPlan} session={session} planId={qrPlan} amountPhp={priceFor(qrPlan)} supportEmail={site.supportEmail} onClose={() => setQrPlan(null)} onSubmitted={qr.reload} /></div>}
            {site.loaded && site.failed && <div className="account-setup-checklist"><b>We couldn't load prices and payment details.</b><p>Check your internet connection, then close and open this window again. Prices shown are the usual ones.</p></div>}
            {site.loaded && !site.failed && !payReady && <NotOpenYet checkout />}
            <div className="account-payment-methods"><small>How paying works</small><div><span>GCash QR only</span><span>One payment, no auto-renew</span><span>Checked by hand</span></div><p>{RENEWAL_NOTE}</p>{site.supportEmail && <p>Need help? Email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p>}</div>
          </div>
        )}
      </section>
    </div>
  );
}

/** Live password strength, so people fix a weak password before they press the button. */
function PasswordMeter({ strength }: { strength: PasswordStrength }) {
  return <div className={`account-pw-meter is-${strength.score}`} aria-live="polite">
    <span className="account-pw-bars" aria-hidden="true">{[1, 2, 3, 4].map((n) => <i key={n} className={strength.score >= n ? "on" : ""} />)}</span>
    <small><b>{strength.label}.</b> {strength.problems[0] ?? (strength.score >= 3 ? "Nice, hard to guess." : "Okay. Longer is safer.")}</small>
  </div>;
}

// What a visitor sees while accounts or payments are not switched on for this site. Owner details
// (which setting is missing and where to add it) live at /setup-check, not in front of customers.
function NotOpenYet({ checkout = false }: { checkout?: boolean }) {
  return <div className="account-setup-checklist">
    <b>{checkout ? "Pro payments open soon." : "Accounts open soon."}</b>
    <p>{checkout ? "GCash payments are not switched on yet, so nothing can be bought today. Please don't send money yet. Free lessons and every career tool already work." : "Sign-up is not switched on yet. Free lessons and tools work without an account."}</p>
  </div>;
}
