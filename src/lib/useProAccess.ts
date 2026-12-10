import { useEffect, useState } from "react";
import type { AuthSession } from "./auth";

export type ProAccess = "checking" | "active" | "free";

/**
 * Whether the signed-in person has an active Pro plan, as the server says (/api/billing-status).
 * Signed out, offline or any error counts as "free": a screen never unlocks on a guess.
 */
export function useProAccess(session: AuthSession | null): ProAccess {
  const [access, setAccess] = useState<ProAccess>(session ? "checking" : "free");
  useEffect(() => {
    if (!session) {
      setAccess("free");
      return;
    }
    let cancelled = false;
    setAccess("checking");
    fetch("/api/billing-status", { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (res) => ((res.ok ? await res.json().catch(() => ({})) : {}) as { status?: string }))
      .then((data) => { if (!cancelled) setAccess(data.status === "active" ? "active" : "free"); })
      .catch(() => { if (!cancelled) setAccess("free"); });
    return () => { cancelled = true; };
  }, [session?.access_token]);
  return access;
}
