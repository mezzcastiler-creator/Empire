export type MembershipCheck = { ok: true; userId: string } | { ok: false; message: string };

/** Verifies the caller's Supabase JWT and active prepaid Pro period on the server. */
export async function requireActivePro(req: Request): Promise<MembershipCheck> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anon = process.env.SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !url || !anon || !service) {
    return { ok: false, message: "Sign in and activate an InterviewMate Pro membership to use AI with your own resume. Account and membership services must be configured by the site owner first." };
  }

  try {
    const authResponse = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
    if (!authResponse.ok) return { ok: false, message: "Please sign in to your InterviewMate account before using this feature." };
    const user = await authResponse.json() as { id?: string };
    if (!user.id) return { ok: false, message: "Please sign in again before using this feature." };

    const query = new URLSearchParams({ select: "status,current_period_end", user_id: `eq.${user.id}`, limit: "1" });
    const billingResponse = await fetch(`${url}/rest/v1/subscriptions?${query.toString()}`, {
      headers: { apikey: service, Authorization: `Bearer ${service}` },
    });
    if (!billingResponse.ok) return { ok: false, message: "We could not verify your membership right now. Please try again shortly." };
    const rows = await billingResponse.json() as Array<{ status?: string; current_period_end?: string }>;
    const record = rows[0];
    if (!record || record.status !== "active" || !record.current_period_end || Date.parse(record.current_period_end) <= Date.now()) {
      return { ok: false, message: "This AI feature requires an active InterviewMate Pro membership. Open Membership in the top menu to choose a plan." };
    }
    return { ok: true, userId: user.id };
  } catch {
    return { ok: false, message: "We could not verify your membership because the account service is unavailable. Please try again." };
  }
}
