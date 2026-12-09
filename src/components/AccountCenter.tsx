import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { authConfigured, referralCode, registerAccount, signInAccount, signOutAccount, type AuthSession } from "../lib/auth";
import { Icon } from "./ui";

type AccountTab = "signin" | "register" | "plans";
type BillingState = { status: "active" | "inactive" | "past_due" | "pending"; plan_id?: string; current_period_end?: string } | null;
type SetupChecks = { accounts: boolean; payments: boolean; privateAI: boolean; missing: string[] };

const PLANS = [
  { id: "free", name: "Free Preview", price: "₱0", cadence: "forever", description: "Try the teaching style and decide which VA path fits you.", features: ["First 3 Start Here beginner lessons", "One sample lesson in each VA niche", "One Practice Lab scenario + 3 interview questions", "3 starter templates + classroom preview", "Microphone hardware/speech test + fictional interview demo"], action: "Start free", free: true },
  { id: "pro-monthly", name: "Pro Career Studio", price: "₱399", cadence: "/ 30 days", description: "The complete training and first-client preparation system.", features: ["All 34 VA career paths and all 88 guided lessons", "Full Original Classroom and every niche workflow", "Complete Practice Lab and Interview Gym", "Client Launchpad, all 31 templates, and portfolio builders", "Live interview copilot with automatic question detection and local profile-based answer coach", "Evidence-checked answer drafts based on your reviewed profile", "Optional Gemini-powered resume analysis and generative answers when paid AI is configured", "Cloud-synced learning progress and account benefits"], action: "Choose monthly", featured: true },
  { id: "pro-annual", name: "Pro Annual", price: "₱3,990", cadence: "/ 365 days", description: "Full-year access to the complete VA Career Studio.", features: ["Everything in Pro Career Studio", "365-day prepaid access", "One payment for the year", "Manual renewal control", "No automatic QR Ph / GCash debit"], action: "Choose annual" },
];

export function AccountCenter({ session, onSessionChange, onClose, initialTab = "signin" }: {
  session: AuthSession | null;
  onSessionChange: (session: AuthSession | null) => void;
  onClose: () => void;
  initialTab?: AccountTab;
}) {
  const [tab, setTab] = useState<AccountTab>(initialTab);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const checkoutAttempt = useRef<{ planId: string; requestId: string } | null>(null);
  const [notice, setNotice] = useState<{ kind: "error" | "ok" | "info"; text: string } | null>(null);
  const [billing, setBilling] = useState<BillingState>(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const [prices, setPrices] = useState({ monthly: 399, annual: 3990 });
  const [checkoutReady, setCheckoutReady] = useState(false);
  const [setupChecks, setSetupChecks] = useState<SetupChecks | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(true);
  const [inviteCopied, setInviteCopied] = useState(false);
  const configured = authConfigured();
  const code = useMemo(() => session ? referralCode(session.user.id) : "", [session]);
  const plans = useMemo(() => PLANS.map((plan) => plan.id === "pro-monthly"
    ? { ...plan, price: `₱${prices.monthly.toLocaleString("en-PH")}` }
    : plan.id === "pro-annual" ? { ...plan, price: `₱${prices.annual.toLocaleString("en-PH")}` } : plan), [prices]);

  useEffect(() => {
    fetch("/api/billing-plans")
      .then((response) => response.json())
      .then((data) => {
        const monthly = Number(data?.plans?.["pro-monthly"]?.amountPhp);
        const annual = Number(data?.plans?.["pro-annual"]?.amountPhp);
        if (Number.isSafeInteger(monthly) && monthly > 0 && Number.isSafeInteger(annual) && annual > 0) setPrices({ monthly, annual });
        setCheckoutReady(Boolean(data?.checkoutReady));
        if (data?.setup && typeof data.setup === "object") {
          setSetupChecks({
            accounts: Boolean(data.setup.accounts),
            payments: Boolean(data.setup.payments),
            privateAI: Boolean(data.setup.privateAI),
            missing: Array.isArray(data.setup.missing) ? data.setup.missing.filter((item: unknown): item is string => typeof item === "string") : [],
          });
        }
      })
      .catch(() => { setCheckoutReady(false); setSetupChecks(null); })
      .finally(() => setCheckoutLoading(false));
  }, []);

  useEffect(() => {
    const payment = new URLSearchParams(window.location.search).get("payment");
    if (payment === "success") setNotice({ kind: "info", text: "Checkout returned successfully. We are waiting for PayMongo's signed payment confirmation before activating Pro." });
    if (payment === "cancelled") setNotice({ kind: "info", text: "Checkout was cancelled. No membership was activated." });
  }, []);

  async function refreshBilling() {
    if (!session || !configured) return;
    setBillingLoading(true);
    try {
      const response = await fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Membership status is temporarily unavailable.");
      const nextBilling = data as BillingState;
      setBilling(nextBilling);
      if (nextBilling?.status === "active") setNotice({ kind: "ok", text: "Your InterviewMate Pro membership is active." });
    } catch {
      setBilling(null);
    } finally {
      setBillingLoading(false);
    }
  }

  useEffect(() => {
    if (session && configured) void refreshBilling();
    else setBilling(null);
  }, [session?.access_token, configured]);

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (tab === "register" && password !== confirmPassword) {
      setNotice({ kind: "error", text: "Your passwords do not match. Please check them and try again." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      if (tab === "register") {
        const referredBy = new URLSearchParams(window.location.search).get("ref") ?? undefined;
        const result = await registerAccount(email, password, fullName, referredBy);
        if (result.session) {
          onSessionChange(result.session);
          setTab("plans");
          setNotice({ kind: "ok", text: "Your account is ready. You can now explore membership." });
        } else {
          setNotice({ kind: "info", text: "Account created. Check your email for the confirmation link, then return here to sign in." });
          setTab("signin");
        }
      } else {
        const next = await signInAccount(email, password);
        onSessionChange(next);
        setTab("plans");
        setNotice({ kind: "ok", text: "You're signed in." });
      }
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Unable to complete that account request." });
    } finally {
      setBusy(false);
      setPassword("");
      setConfirmPassword("");
    }
  }

  async function subscribe(planId: string) {
    if (!session) {
      setTab("register");
      setNotice({ kind: "info", text: "Create your free account or sign in first. Your learning access will be linked to that account." });
      return;
    }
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
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "Could not open secure checkout." });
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
      setNotice({ kind: "ok", text: "Your personal invite link is ready to share." });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setNotice({ kind: "error", text: "Sharing was blocked by this browser. Copy the invite link manually." });
    }
  }

  async function logout() {
    await signOutAccount(session);
    onSessionChange(null);
    setBilling(null);
    setTab("signin");
    setNotice({ kind: "ok", text: "You have signed out." });
  }

  return (
    <div className="account-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
        <button className="account-close" type="button" aria-label="Close account window" onClick={onClose}><Icon name="x" size={18} /></button>
        <div className="account-modal-head">
          <span className="account-brand-mark">IM</span>
          <p className="v35-kicker"><span /> YOUR CAREER STUDIO ACCOUNT</p>
          <h2 id="account-title">{session ? "Welcome to your studio." : tab === "register" ? "Create your account." : tab === "plans" ? "Choose your next step." : "Your next chapter starts here."}</h2>
          <p>{session ? "Keep your learning journey connected and choose the access that fits your goals." : "Save your learning journey, build your portfolio, and keep your membership in one place."}</p>
        </div>

        {notice && <div className={`account-notice ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</div>}

        {!session && tab !== "plans" && (
          <>
            <div className="account-tabs"><button className={tab === "signin" ? "active" : ""} onClick={() => { setTab("signin"); setNotice(null); }}>Sign in</button><button className={tab === "register" ? "active" : ""} onClick={() => { setTab("register"); setNotice(null); }}>Create account</button></div>
            {!configured ? <div className="account-setup-panel">
              <span className="account-setup-icon"><Icon name="shield" size={22}/></span>
              <div><b>Secure accounts are not connected yet.</b><p>Registration and sign-in are paused until the site owner connects Supabase. Don't enter a password here yet; no account request can be sent from this deployment.</p>
              <ol><li>Create a free Supabase project.</li><li>Add the project URL and public anon key to Netlify build variables.</li><li>Add the server-side Supabase URL, anon key, and service-role key to Netlify functions.</li><li>Redeploy and test email confirmation, sign-in, and sign-out.</li></ol></div>
            </div> : <form className="account-form" onSubmit={submitAuth}>
              {tab === "register" && <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" placeholder="Your name" required /></label>}
              <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>
              <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={tab === "register" ? "new-password" : "current-password"} placeholder="At least 8 characters" minLength={8} required /></label>
              {tab === "register" && <label>Confirm password<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Enter your password again" minLength={8} required /></label>}
              <button className="v35-btn v35-btn-primary account-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : tab === "register" ? "Create my free account" : "Sign in securely"}<Icon name="arrow" size={16} /></button>
            </form>}
            <p className="account-legal">By continuing, you agree to use the platform responsibly. Never upload private client data to practice exercises.</p>
          </>
        )}

        {session && (
          <div className="account-signed-in">
            <div className="account-user-row"><span className="account-avatar">{(session.user.user_metadata?.full_name as string | undefined)?.slice(0, 1).toUpperCase() || session.user.email?.slice(0, 1).toUpperCase() || "U"}</span><span><b>{(session.user.user_metadata?.full_name as string | undefined) || "Your account"}</b><small>{session.user.email}</small></span><span className="account-status-chip">SIGNED IN</span></div>
            <div className="account-membership-status">
              <span className="membership-orbit">✦</span>
              <div><small>YOUR MEMBERSHIP</small><b>{billingLoading ? "Checking access…" : billing?.status === "active" ? "InterviewMate Pro" : "Free Studio"}</b><span>{billing?.status === "active" && billing.current_period_end ? `Access until ${new Date(billing.current_period_end).toLocaleDateString()}` : "Upgrade whenever you're ready."}</span></div>
              <span className={`account-state-dot ${billing?.status === "active" ? "active" : ""}`} />
            </div>
            <div className="account-invite-card"><div><small>GROW THE COMMUNITY</small><b>Invite a friend to learn with you.</b><span>Your personal invite code: <strong>{code}</strong></span></div><button onClick={inviteFriends}>{inviteCopied ? "Copied!" : "Invite friends"}<Icon name="arrow" size={15} /></button></div>
            <button className="account-logout" onClick={logout}>Sign out</button>
          </div>
        )}

        {(tab === "plans" || session) && (
          <div className="account-plans">
            <div className="account-plans-heading"><small>MEMBERSHIP OPTIONS</small><h3>Unlock the complete VA Career Studio.</h3><p>Free is a limited preview. Pro unlocks the full beginner-to-client curriculum, every niche lesson, all templates, the complete practice library, Client Launchpad, and private-profile live interview AI. Access is activated only after PayMongo confirms payment.</p></div>
            <div className="account-plan-grid">
              {plans.map((plan) => <article className={`account-plan ${plan.featured ? "featured" : ""}`} key={plan.id}>
                {plan.featured && <span className="account-plan-ribbon">MOST POPULAR</span>}
                <h4>{plan.name}</h4><p>{plan.description}</p><div className="account-plan-price">{plan.price}<small>{plan.cadence}</small></div>
                <ul>{plan.features.map((feature) => <li key={feature}><Icon name="check" size={14} />{feature}</li>)}</ul>
                {plan.free ? <button className="account-plan-button free-plan" onClick={() => { onClose(); }}>Continue free</button> : <button className="account-plan-button" disabled={busy || checkoutLoading || !checkoutReady || billing?.status === "active"} onClick={() => subscribe(plan.id)}>{billing?.status === "active" ? "Pro is active" : busy ? "Opening checkout…" : checkoutLoading ? "Checking setup…" : !checkoutReady ? "Setup incomplete — see checklist" : plan.action}<Icon name="arrow" size={14} /></button>}
              </article>)}
            </div>
            {checkoutReady && setupChecks && !setupChecks.privateAI && <div className="account-ai-optional-note"><b>Pro checkout is ready.</b> The local live-interview coach is included and works without an AI API. Gemini-powered generative resume analysis and enhanced answers are optional and are not active yet.</div>}
            {!checkoutReady && <div className="account-setup-checklist">
              <b>Secure checkout is not connected yet.</b>
              <p>Checkout needs the secure account system and payment provider. The local interview coach works without an AI API; Gemini-powered generative answers are an optional enhancement that can be enabled later.</p>
              <ul>
                <li><span className={setupChecks?.accounts ? "ready" : "missing"}>{setupChecks?.accounts ? "✓" : "1"}</span><span><b>Accounts & membership database</b><small>{setupChecks ? (setupChecks.accounts ? "Supabase connected" : "Connect Supabase Auth, database, and server keys") : "Unable to verify connection"}</small></span></li>
                <li><span className={setupChecks?.payments ? "ready" : "missing"}>{setupChecks?.payments ? "✓" : "2"}</span><span><b>Payment provider</b><small>{setupChecks ? (setupChecks.payments ? "PayMongo keys and webhook configured" : "Activate PayMongo and add its secret key plus signed webhook secret") : "Unable to verify connection"}</small></span></li>
                <li><span className={setupChecks?.privateAI ? "ready" : "optional"}>{setupChecks?.privateAI ? "✓" : "·"}</span><span><b>Optional Gemini-powered AI enhancement</b><small>{setupChecks ? (setupChecks.privateAI ? "Paid Gemini API configured for private-profile analysis and generative answer enhancement" : "Not configured. The local live-interview coach still works; paid Gemini can be enabled later.") : "Optional service; not required to activate Pro Academy."}</small></span></li>
              </ul>
              <p className="account-setup-footnote">Never paste API keys or passwords into this page or into chat. Add them only in the correct provider dashboard and Netlify environment variables.</p>
            </div>}
            <div className="account-payment-methods"><small>PAYMENT METHODS (SUBJECT TO MERCHANT APPROVAL)</small><div><span>GCash via QR Ph</span><span>Maya via QR Ph</span><span>GoTyme via QR Ph</span><span>Participating bank apps via QR Ph</span><span>Direct GCash / Maya only if PayMongo approves and enables them</span></div><p>Monthly and annual plans are prepaid access periods and require manual renewal. Automatic recurring charges are not enabled for GCash or QR Ph.</p></div>
          </div>
        )}
      </section>
    </div>
  );
}
