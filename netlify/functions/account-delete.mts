// POST /api/account-delete: permanently deletes the signed-in member's account.
// Needs the member's current session plus the typed confirmation phrase. The service-role
// key stays on the server. Profile, membership, referral and progress rows are removed by
// ON DELETE CASCADE; payment attempt rows keep amounts for accounting but lose the user link.

import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { DELETE_CONFIRMATION, serviceHeaders, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";


export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`account-delete:${ip}`, 5, 10 * 60 * 1000)) return json({ error: "Too many attempts. Please wait a few minutes." }, 429);
  const admin = supabaseAdminConfig();
  if (!admin) return json({ error: "Account services are not configured." }, 503);
  const user = await verifiedUser(req, admin);
  if (!user) return json({ error: "Please sign in again before deleting your account." }, 401);
  const body = await req.json().catch(() => null) as { confirm?: unknown } | null;
  if (body?.confirm !== DELETE_CONFIRMATION) return json({ error: `Type ${DELETE_CONFIRMATION} to confirm.` }, 400);

  const response = await fetch(`${admin.url}/auth/v1/admin/users/${encodeURIComponent(user.id)}`, {
    method: "DELETE",
    headers: serviceHeaders(admin),
  }).catch(() => null);
  if (!response?.ok) {
    console.error("Account deletion failed", response?.status ?? "network");
    return json({ error: "We could not delete the account right now. Nothing was removed. Please try again later." }, 502);
  }
  return json({ deleted: true });
};

export const config: Config = {
  path: "/api/account-delete",
  rateLimit: { windowLimit: 5, windowSize: 600, aggregateBy: ["ip", "domain"] },
};
