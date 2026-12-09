import type { Config } from "@netlify/functions";
import { isSameOrigin, json } from "../lib/guard";

export default async (req: Request) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!token || !supabaseUrl || !anonKey || !serviceKey) return json({ error: "Membership service is not configured." }, 503);

  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: `Bearer ${token}` } });
  if (!authResponse.ok) return json({ error: "Please sign in again." }, 401);
  const user = await authResponse.json() as { id?: string };
  if (!user.id) return json({ error: "Please sign in again." }, 401);

  const query = new URLSearchParams({ select: "plan_id,status,current_period_end", user_id: `eq.${user.id}`, limit: "1" });
  const response = await fetch(`${supabaseUrl}/rest/v1/subscriptions?${query.toString()}`, {
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
  });
  if (!response.ok) return json({ error: "Could not retrieve membership status." }, 502);
  const rows = await response.json() as Array<{ plan_id: string; status: string; current_period_end: string }>;
  const row = rows[0];
  if (!row) return json({ status: "inactive" });
  const active = row.status === "active" && Date.parse(row.current_period_end) > Date.now();
  return json({ status: active ? "active" : "inactive", plan_id: active ? row.plan_id : undefined, current_period_end: row.current_period_end });
};

export const config: Config = {
  path: "/api/billing-status",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
