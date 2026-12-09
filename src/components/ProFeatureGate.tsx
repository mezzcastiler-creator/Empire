import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AuthSession } from "../lib/auth";
import { Icon } from "./ui";

type GateStatus = "checking" | "active" | "free";

export function ProFeatureGate({
  session,
  feature,
  onUpgrade,
  onTryDemo,
  onAccessGranted,
  children,
}: {
  session: AuthSession | null;
  feature: string;
  onUpgrade: () => void;
  onTryDemo: () => void;
  onAccessGranted?: () => void;
  children: ReactNode;
}) {
  const [status, setStatus] = useState<GateStatus>(session ? "checking" : "free");
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);
  const accessCallback = useRef(onAccessGranted);
  const accessNotified = useRef(false);
  accessCallback.current = onAccessGranted;

  useEffect(() => {
    if (status !== "active") { accessNotified.current = false; return; }
    if (!accessNotified.current) {
      accessNotified.current = true;
      accessCallback.current?.();
    }
  }, [status]);

  useEffect(() => {
    if (!session) {
      setStatus("free");
      setMessage("");
      return;
    }
    let cancelled = false;
    setStatus("checking");
    setMessage("");
    fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const data = await response.json().catch(() => ({})) as { status?: string; error?: string };
        if (!response.ok) throw new Error(data.error || "We could not verify your membership.");
        return data;
      })
      .then((data) => {
        if (!cancelled) setStatus(data.status === "active" ? "active" : "free");
      })
      .catch((error) => {
        if (!cancelled) {
          setStatus("free");
          setMessage(error instanceof Error ? error.message : "Membership verification is unavailable.");
        }
      });
    return () => { cancelled = true; };
  }, [session?.access_token, retry]);

  if (status === "checking") return <main className="pro-gate-page"><section className="pro-gate-card"><span className="pro-gate-icon"><Icon name="shield" size={25}/></span><span className="academy-kicker">Secure membership check</span><h1>Checking your Pro access…</h1><p>We're verifying your account before opening {feature.toLowerCase()}.</p></section></main>;
  if (status === "active") return <>{children}</>;

  return <main className="pro-gate-page">
    <section className="pro-gate-card">
      <span className="pro-gate-icon"><Icon name="lock" size={25}/></span>
      <span className="academy-kicker">InterviewMate Pro feature</span>
      <h1>Your first client interview deserves more than guesswork.</h1>
      <p className="pro-gate-lede">{feature} is included in Pro Career Studio. Free members can try the scripted demo, sample lessons, and microphone test before upgrading.</p>
      <div className="pro-gate-benefits">
        <div><Icon name="mic" size={18}/><span><b>Automatic question detection</b><small>No need to switch between interviewer and candidate.</small></span></div>
        <div><Icon name="file" size={18}/><span><b>Profile-based answer guidance</b><small>Local coach drafts answers from the experience you reviewed.</small></span></div>
        <div><Icon name="shield" size={18}/><span><b>Honest evidence checks</b><small>Prompts you when your profile does not support a claim.</small></span></div>
        <div><Icon name="spark" size={18}/><span><b>Optional generative AI</b><small>Enhanced answers are available when the site owner enables paid Gemini.</small></span></div>
      </div>
      {message && <p className="pro-gate-message" role="status">{message} If you have already paid, sign in again or ask support to check your payment confirmation.</p>}
      <div className="pro-gate-actions">
        <button className="btn btn-primary" onClick={onUpgrade}>Unlock Pro <Icon name="arrow" size={15}/></button>
        <button className="btn btn-ghost" onClick={onTryDemo}>Try the free demo</button>
      </div>
      {message && <button className="pro-gate-retry" onClick={() => setRetry((value) => value + 1)}>Check membership again</button>}
    </section>
  </main>;
}
