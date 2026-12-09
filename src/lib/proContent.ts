import { useEffect, useState } from "react";
import { TRACKS as FREE_TRACKS, TOOLKIT as FREE_TOOLKIT, type AcademyTrack, type ToolkitItem } from "../academy/catalog";
import { FREE_STUDIO } from "../academy/studio-samples";
import type { StudioContent } from "../academy/studio-types";
import type { AuthSession } from "./auth";

export type MembershipState = "checking" | "free" | "pro";

export interface ProContent {
  membership: MembershipState;
  message: string | null;
  tracks: AcademyTrack[];
  toolkit: ToolkitItem[];
  studio: StudioContent;
}

const FREE: Omit<ProContent, "membership" | "message"> = { tracks: FREE_TRACKS, toolkit: FREE_TOOLKIT, studio: FREE_STUDIO };

// One request per sign-in, shared by every screen that needs Pro content.
let cache: { token: string; promise: Promise<ProContent> } | null = null;

async function load(session: AuthSession): Promise<ProContent> {
  const auth = { headers: { Authorization: `Bearer ${session.access_token}` } };
  const billingResponse = await fetch("/api/billing-status", auth);
  const billing = await billingResponse.json().catch(() => ({})) as { status?: string; error?: string };
  if (!billingResponse.ok) throw new Error(billing.error || "Membership verification is unavailable.");
  if (billing.status !== "active") return { ...FREE, membership: "free", message: null };
  // The full library only ever comes from the server, after it checks the membership again.
  const response = await fetch("/api/academy-content", auth);
  const content = await response.json().catch(() => ({})) as { tracks?: AcademyTrack[]; toolkit?: ToolkitItem[]; studio?: StudioContent; error?: string };
  if (!response.ok || !Array.isArray(content.tracks) || !Array.isArray(content.toolkit)) {
    throw new Error(content.error || "We could not unlock the full library. Your account is safe on the free preview.");
  }
  return { membership: "pro", message: null, tracks: content.tracks, toolkit: content.toolkit, studio: content.studio ?? FREE_STUDIO };
}

export function useProContent(session: AuthSession | null): ProContent {
  const [state, setState] = useState<ProContent>({ ...FREE, membership: session ? "checking" : "free", message: null });
  useEffect(() => {
    if (!session) { setState({ ...FREE, membership: "free", message: null }); return; }
    let cancelled = false;
    setState((current) => ({ ...current, membership: "checking", message: null }));
    if (!cache || cache.token !== session.access_token) cache = { token: session.access_token, promise: load(session) };
    const pending = cache.promise;
    pending
      .then((result) => { if (!cancelled) setState(result); })
      .catch((error) => {
        if (cache?.promise === pending) cache = null;
        if (!cancelled) setState({ ...FREE, membership: "free", message: error instanceof Error ? error.message : "Membership could not be verified. Showing the free preview." });
      });
    return () => { cancelled = true; };
  }, [session?.access_token]);
  return state;
}
