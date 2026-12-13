// GET /api/billing-history: the signed-in member's own PayMongo payments from before v3.14, kept
// as history (GCash payments are listed by /api/manual-payment). Reads with the member's own
// token, so Supabase row-level security limits the rows to theirs.

import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { bearerToken, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";
import { displayStatus, type PaymentAttemptRow } from "../lib/billing-history";

export default async (req: Request, context?: { ip?: string }) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`history:${ip}`, 40, 60 * 1000)) return json({ error: "Too many requests. Please wait a moment." }, 429);
  const admin = supabaseAdminConfig();
  if (!admin) return json({ error: "Membership service is not configured." }, 503);
  const user = await verifiedUser(req, admin);
  if (!user) return json({ error: "Please sign in again." }, 401);

  const query = new URLSearchParams({
    select: "reference_number,plan_id,amount_php,currency,status,payment_method,failure_message,created_at,updated_at",
    order: "created_at.desc",
    limit: "20",
  });
  const response = await fetch(`${admin.url}/rest/v1/payment_attempts?${query.toString()}`, {
    headers: { apikey: admin.anonKey, Authorization: `Bearer ${bearerToken(req)}` },
  }).catch(() => null);
  if (!response?.ok) return json({ error: "Payment history is not available right now." }, 502);
  const rows = await response.json() as PaymentAttemptRow[];
  return json({ payments: rows.map((row) => ({ ...row, status: displayStatus(row) })) });
};

export const config: Config = {
  path: "/api/billing-history",
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
