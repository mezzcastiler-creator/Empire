import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  DELETE_CONFIRMATION, authConfigured, checkPassword, deleteAccount, referralCode, registerAccount, requestPasswordReset,
  resendVerification, setNewPassword, signInAccount, signOutAccount, updateProfileName, type AuthSession, type PasswordStrength,
} from "../lib/auth";
import { PAYMENT_METHOD_LABELS, PLAN_CARDS, RENEWAL_NOTE, pesos } from "../lib/membership";
import { QR_METHODS } from "../../shared/manual-pay";
import { QrPay, QrSubmissions, useQrSubmissions } from "./QrPay";
import { useModalDialog } from "../lib/useModalDialog";
import { Icon } from "./ui";

export type AccountTab = "signin" | "register" | "forgot" | "reset" | "plans" | "profile";
export type AccountNotice = { kind: "error" | "ok" | "info"; text: string };
type BillingState = { status: "active" | "inactive"; plan_id?: string; current_period_end?: string } | null;
type PaymentRow = { reference_number: string; plan_id: string; amount_php: number; status: string; payment_method: string | null; failure_message: string | null; created_at: string };
type CheckoutWatch = { state: "idle" | "waiting" | "active" | "failed" | "timeout" | "cancelled"; reference?: string };

const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for payment",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
  partially_refunded: "Partly refunded",
  not_completed: "Not completed",
};

const PAY_WITH: Record<string, string> = { gcash: "GCash", maya: "Maya", bank: "your bank app" };

/** ["GCash", "Maya", "your bank app"] → "GCash, Maya or your bank app". */
function listWords(words: string[]): string {
  return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} or ${words[words.length - 1]}`;
}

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
  const checkoutAttempt = useRef<{ planId: string; requestId: string } | null>(null);
  const [notice, setNotice] = useState<AccountNotice | null>(initialNotice);
  const [showResend, setShowResend] = useState(false);
  const [billing, setBilling] = useState<BillingState>(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const [prices, setPrices] = useState({ monthly: 399, annual: 3990 });
  const [methods, setMethods] = useState<string[]>(["qrph"]);
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const [qrReady, setQrReady] = useState(false);
  const [qrMethodIds, setQrMethodIds] = useState<string[]>([]);
  const [qrPlan, setQrPlan] = useState<string | null>(null);
  const qrPanel = useRef<HTMLDivElement>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [history, setHistory] = useState<PaymentRow[] | null>(null);
  const [historyError, setHistoryError] = useState("");
  const [profileName, setProfileName] = useState(session ? nameOf(session) : "");
  const [deleteText, setDeleteText] = useState("");
  const [watch, setWatch] = useState<CheckoutWatch>({ state: "idle" });
  const configured = authConfigured();
  const code = useMemo(() => session ? referralCode(session.user.id) : "", [session]);
  const isPro = billing?.status === "active";
  // Pay by QR is used when PayMongo is not set up and the owner has added at least one QR code.
  // The server lists the methods it accepts; the images come from the same shared file.
  const qrMethods = useMemo(() => QR_METHODS.filter((method) => method.image && qrMethodIds.includes(method.id)), [qrMethodIds]);
  const useQr = !checkoutReady && qrReady && qrMethods.length > 0;
  const payReady = checkoutReady || useQr;
  const qr = useQrSubmissions(session, configured);
  const pendingQr = qr.rows?.filter((row) => row.status === "pending") ?? [];

  useEffect(() => { if (session) setProfileName(nameOf(session)); }, [session?.user.id]);

  useEffect(() => {
    fetch("/api/billing-plans")
      .then((response) => response.json())
      .then((data) => {
        const monthly = Number(data?.plans?.["pro-monthly"]?.amountPhp);
        const annual = Number(data?.plans?.["pro-annual"]?.amountPhp);
        if (Number.isSafeInteger(monthly) && monthly > 0 && Number.isSafeInteger(annual) && annual > 0) setPrices({ monthly, annual });
        if (Array.isArray(data?.paymentMethods) && data.paymentMethods.length) setMethods(data.paymentMethods.filter((item: unknown): item is string => typeof item === "string"));
        setCheckoutReady(Boolean(data?.checkoutReady));
        setQrReady(Boolean(data?.qr?.ready));
        if (Array.isArray(data?.qr?.methods)) setQrMethodIds(data.qr.methods.filter((item: unknown): item is string => typeof item === "string"));
      })
      .catch(() => { setCheckoutReady(false); setQrReady(false); })
      .finally(() => setCheckoutLoading(false));
  }, []);

  // Coming back from PayMongo. The success page alone never unlocks anything: we wait for the
  // signed webhook to switch membership on, and only then say Pro is active.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const payment = params.get("payment");
    const reference = params.get("reference") ?? undefined;
    if (payment === "cancelled") setWatch({ state: "cancelled", reference });
    if (payment === "success") setWatch({ state: "waiting", reference });
    if (payment) {
      params.delete("payment");
      params.delete("reference");
      const query = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : "") + window.location.hash);
    }
  }, []);

  useEffect(() => {
    if (watch.state !== "waiting" || !session) return;
    let tries = 0;
    let stopped = false;
    const check = async () => {
      tries += 1;
      try {
        const statusResponse = await fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } });
        const status = await statusResponse.json().catch(() => ({}));
        if (statusResponse.ok && status.status === "active") {
          setBilling(status as BillingState);
          setWatch((current) => ({ ...current, state: "active" }));
          return;
        }
        if (watch.reference) {
          const historyResponse = await fetch(`/api/billing-history?reference=${encodeURIComponent(watch.reference)}`, { headers: { Authorization: `Bearer ${session.access_token}` } });
          const data = await historyResponse.json().catch(() => ({}));
          if (data?.payments?.[0]?.status === "failed") { setWatch((current) => ({ ...current, state: "failed" })); return; }
        }
      } catch { /* try again on the next tick */ }
      if (stopped) return;
      if (tries >= 30) setWatch((current) => ({ ...current, state: "timeout" }));
      else timer = window.setTimeout(check, 4000);
    };
    let timer = window.setTimeout(check, 1200);
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [watch.state, watch.reference, session?.access_token]);

  async function refreshBilling() {
    if (!session || !configured) return;
    setBillingLoading(true);
    try {
      const response = await fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Membership status is temporarily unavailable.");
      setBilling(data as BillingState);
    } catch {
      setBilling(null);
    } finally {
      setBillingLoading(false);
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
    if (session && configured) void refreshBilling();
    else setBilling(null);
  }, [session?.access_token, configured]);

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

  async function subscribe(planId: string) {
    if (!session) {
      go("register");
      setNotice({ kind: "info", text: "Create your free account or sign in first, so your Pro access is linked to you." });
      return;
    }
    if (useQr) {
      setNotice(null);
      setQrPlan(planId);
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setNotice(null);
    try {
      if (!checkoutAttempt.current || checkoutAttempt.current.planId !== planId) {
        checkoutAttempt.current = { planId, requestId: window.crypto.randomUUID() };
      }
      const response = await fetch("/api/create-checkout", {
        method: "POST",
        headers: { "content-type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ planId, requestId: checkoutAttempt.current.requestId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.checkoutUrl !== "string") {
        checkoutAttempt.current = null;
        throw new Error(data.error || "Secure checkout is not available yet. Please try again later.");
      }
      window.location.assign(data.checkoutUrl);
    } catch (error) {
      const offline = error instanceof TypeError;
      setNotice({ kind: "error", text: offline ? "We couldn't reach the server. Check your internet connection and try again." : error instanceof Error ? error.message : "Could not open secure checkout." });
      setBusy(false);
      inFlight.current = false;
    }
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
    go("signin");
    setNotice({ kind: "ok", text: "You have signed out." });
  }

  // Focus moves into the window, Tab stays inside, Escape closes, and focus returns to the account button.
  const dialogRef = useRef<HTMLElement>(null);
  useModalDialog(dialogRef, onClose, ".account-link, .mobile-account-button");

  const planButtonLabel = (planId: string, action: string) => busy ? "Opening checkout…" : checkoutLoading ? "Checking setup…" : !payReady ? "Pro checkout opens soon" : isPro ? `Renew: add ${planId === "pro-annual" ? 365 : 30} days` : action;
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

        {watch.state !== "idle" && <div className={`account-checkout-watch is-${watch.state}`} role="status">
          {watch.state === "waiting" && (session
            ? <><span className="account-spinner" aria-hidden="true" /><div><b>Confirming your payment with PayMongo…</b><p>This usually takes a few seconds. Pro switches on only after PayMongo's signed confirmation reaches our server. You can keep this window open.</p></div></>
            : <div><b>Sign in to see your payment status.</b><p>Your payment is linked to the account you used at checkout{watch.reference ? ` (reference ${watch.reference})` : ""}.</p></div>)}
          {watch.state === "active" && <div><b>Payment confirmed. Pro is active.</b><p>{billing?.current_period_end ? `Your access runs until ${new Date(billing.current_period_end).toLocaleDateString("en-PH", { dateStyle: "long" })}.` : "Enjoy the full studio."}</p></div>}
          {watch.state === "failed" && <div><b>The payment did not go through.</b><p>Nothing was charged for Pro and your account is unchanged. You can try again with another method.</p></div>}
          {watch.state === "timeout" && <div><b>We haven't received PayMongo's confirmation yet.</b><p>Some QR Ph and bank payments take longer. Check again in a few minutes{watch.reference ? `, and keep reference ${watch.reference}` : ""}. If money left your account but Pro is still off after an hour, contact support with that reference.</p><button className="account-text-button" onClick={() => setWatch((current) => ({ ...current, state: "waiting" }))}>Check again</button></div>}
          {watch.state === "cancelled" && <div><b>Checkout was cancelled.</b><p>No payment was taken and nothing changed on your account. You can pick a plan again whenever you're ready.</p></div>}
        </div>}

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
            {qr.isAdmin && onAdmin && <button className="account-admin-link" type="button" onClick={() => { onClose(); onAdmin(); }}><Icon name="shield" size={16} /><span><b>Review QR payments</b><small>Only you see this, as the site owner.</small></span><Icon name="arrow" size={15} /></button>}
            <div className="account-user-row"><span className="account-avatar" aria-hidden="true">{nameOf(session).slice(0, 1).toUpperCase() || session.user.email?.slice(0, 1).toUpperCase() || "U"}</span><span><b>{nameOf(session) || "Your account"}</b><small>{session.user.email}</small></span><span className="account-status-chip">Signed in</span></div>
            <div className="account-membership-status">
              <span className="membership-orbit" aria-hidden="true">✦</span>
              <div><small>Your membership</small><b>{billingLoading ? "Checking access…" : isPro ? (billing?.plan_id === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days") : "Free Studio"}</b><span>{isPro && billing?.current_period_end ? `Access until ${new Date(billing.current_period_end).toLocaleDateString("en-PH", { dateStyle: "long" })}. Renew manually any time.` : billing?.current_period_end ? `Your Pro access ended on ${new Date(billing.current_period_end).toLocaleDateString("en-PH", { dateStyle: "long" })}.` : "Upgrade whenever you're ready."}</span></div>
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
              <h3 id="history-title">Payment history</h3>
              {qr.rows && <QrSubmissions rows={qr.rows} methods={QR_METHODS} />}
              {historyError ? (!qr.rows?.length && <p className="account-muted">{historyError}</p>) : history === null ? <p className="account-muted">Loading…</p> : history.length === 0 ? (!qr.rows?.length && <p className="account-muted">No payments yet.</p>) : (
                <ul>{history.map((row) => <li key={row.reference_number}>
                  <span><b>{row.plan_id === "pro-annual" ? "Pro for 365 days" : "Pro for 30 days"}</b><small>{new Date(row.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })} · {row.reference_number}{row.payment_method ? ` · ${PAYMENT_METHOD_LABELS[row.payment_method]?.split(" (")[0] ?? row.payment_method}` : ""}</small>{row.failure_message && <small className="account-fail">{row.failure_message}</small>}</span>
                  <span className={`account-pay-status is-${row.status}`}>{STATUS_LABEL[row.status] ?? row.status}</span>
                  <strong>{pesos(row.amount_php)}</strong>
                </li>)}</ul>
              )}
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
            <div className="account-plans-heading"><small>MEMBERSHIP</small><h3>Free to start. Pro when you're ready.</h3><p>{useQr ? `Scan our QR with ${listWords(qrMethods.map((method) => PAY_WITH[method.id]))}. Pro switches on once we confirm your payment, usually within the day.` : checkoutReady ? "Pro switches on only after PayMongo confirms your payment." : "Pro switches on only after your payment is confirmed."}{onComparePlans && <> <button className="account-text-button inline" onClick={() => { onClose(); onComparePlans(); }}>Compare Free and Pro</button></>}</p></div>
            <div className="account-plan-grid">
              {PLAN_CARDS.map((plan) => <article className={`account-plan ${plan.featured ? "featured" : ""}`} key={plan.id}>
                {plan.featured && <span className="account-plan-ribbon">Most chosen</span>}
                <h4>{plan.name}</h4><p>{plan.description}</p><div className="account-plan-price">{pesos(priceFor(plan.id))}<small>{plan.cadence}</small></div>
                <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" size={14} />{feature}</li>)}</ul>
                {plan.id === "free" ? <button className="account-plan-button free-plan" onClick={onClose}>{plan.action}</button> : <button className="account-plan-button" aria-pressed={useQr ? qrPlan === plan.id : undefined} disabled={busy || checkoutLoading || !payReady} onClick={() => subscribe(plan.id)}>{planButtonLabel(plan.id, plan.action)}<Icon name="arrow" size={14} /></button>}
              </article>)}
            </div>
            {pendingQr.length > 0 && <div className="account-notice info" role="status">Your {pendingQr.length === 1 ? "payment" : `${pendingQr.length} payments`} ({pendingQr.map((row) => row.reference_code).join(", ")}) {pendingQr.length === 1 ? "is" : "are"} waiting for review. Pro switches on as soon as {pendingQr.length === 1 ? "it is" : "they are"} confirmed.</div>}
            {useQr && session && qrPlan && <div ref={qrPanel}><QrPay key={qrPlan} session={session} planId={qrPlan} amountPhp={priceFor(qrPlan)} methods={qrMethods} onClose={() => setQrPlan(null)} onSubmitted={qr.reload} /></div>}
            {!payReady && !checkoutLoading && <NotOpenYet checkout />}
            <div className="account-payment-methods"><small>How you can pay</small><div>{useQr ? qrMethods.map((method) => <span key={method.id}>{/QR/.test(method.label) ? method.label : `${method.label} QR`}</span>) : methods.map((method) => <span key={method}>{PAYMENT_METHOD_LABELS[method] ?? method}</span>)}</div><p>{RENEWAL_NOTE}</p></div>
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
    <b>{checkout ? "Pro checkout opens soon." : "Accounts open soon."}</b>
    <p>{checkout ? "Payments are not switched on yet, so nothing can be bought today. Free lessons and every career tool already work." : "Sign-up is not switched on yet. Free lessons and tools work without an account."}</p>
  </div>;
}
