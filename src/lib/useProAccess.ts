import { useEffect, useRef, useState } from "react";
import type { AuthSession } from "./auth";

export type ProAccess = "checking" | "active" | "free";

const MEMBERSHIP_CHANGED = "interviewmate:membership-changed";

/** Tell every screen to ask the server again, for example after a GCash payment was approved. */
export function announceMembershipChange(): void {
  window.dispatchEvent(new Event(MEMBERSHIP_CHANGED));
}

/**
 * Whether the signed-in person has an active Pro plan, as the server says (/api/billing-status).
 * Signed out, offline or any error counts as "free": a screen never unlocks on a guess.
 * Asks again when the account window reports a change in membership.
 */
export function useProAccess(session: AuthSession | null): ProAccess {
  const [access, setAccess] = useState<ProAccess>(session ? "checking" : "free");
  const [tick, setTick] = useState(0);
  const checkedToken = useRef<string | null>(null);
  useEffect(() => {
    const again = () => setTick((value) => value + 1);
    window.addEventListener(MEMBERSHIP_CHANGED, again);
    return () => window.removeEventListener(MEMBERSHIP_CHANGED, again);
  }, []);
  useEffect(() => {
    if (!session) {
      checkedToken.current = null;
      setAccess("free");
      return;
    }
    let cancelled = false;
    // A new sign-in shows "checking"; a re-check after an approval keeps the screen as it is.
    if (checkedToken.current !== session.access_token) setAccess("checking");
    checkedToken.current = session.access_token;
    fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (res) => ((res.ok ? await res.json().catch(() => ({})) : {}) as { status?: string }))
      .then((data) => { if (!cancelled) setAccess(data.status === "active" ? "active" : "free"); })
      .catch(() => { if (!cancelled) setAccess("free"); });
    return () => { cancelled = true; };
  }, [session?.access_token, tick]);
  return access;
}
