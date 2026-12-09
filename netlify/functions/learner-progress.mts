import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";

async function getUserId(req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anon = process.env.SUPABASE_ANON_KEY;
  if (!token || !url || !anon) return null;
  const response = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string };
  return user.id ?? null;
}

export default async (req: Request) => {
  if (req.method !== "GET" && req.method !== "PUT") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`progress:${ip}`, 90, 60 * 1000)) return json({ error: "Too many progress sync requests. Please wait a moment." }, 429);

  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return json({ error: "Cloud progress sync is not configured." }, 503);
  const userId = await getUserId(req);
  if (!userId) return json({ error: "Please sign in again." }, 401);

  const headers = { apikey: service, Authorization: `Bearer ${service}`, "Content-Type": "application/json" };
  if (req.method === "GET") {
    const query = new URLSearchParams({ select: "progress,updated_at", user_id: `eq.${userId}`, limit: "1" });
    const response = await fetch(`${url}/rest/v1/learner_progress?${query.toString()}`, { headers });
    if (!response.ok) return json({ error: "Could not load cloud progress." }, 502);
    const rows = await response.json() as Array<{ progress?: unknown; updated_at?: string }>;
    const progress = rows[0]?.progress;
    if (!progress || typeof progress !== "object" || Array.isArray(progress)) return json({ progress: {} });
    const clean = Object.fromEntries(Object.entries(progress as Record<string, unknown>).filter(([key, value]) => /^[a-z0-9-]{2,100}$/i.test(key) && typeof value === "boolean"));
    return json({ progress: clean, updatedAt: rows[0]?.updated_at ?? null });
  }

  const body = await req.json().catch(() => null) as { progress?: unknown } | null;
  const progress = body?.progress;
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) return json({ error: "Progress must be an object." }, 400);
  const entries = Object.entries(progress as Record<string, unknown>);
  if (entries.length > 500 || entries.some(([key, value]) => !/^[a-z0-9-]{2,100}$/i.test(key) || typeof value !== "boolean")) return json({ error: "Progress contains invalid lesson records." }, 400);

  const response = await fetch(`${url}/rest/v1/learner_progress?on_conflict=user_id`, {
    method: "POST",
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: userId, progress, updated_at: new Date().toISOString() }),
  });
  if (!response.ok) return json({ error: "Could not save cloud progress." }, 502);
  return json({ saved: true });
};

export const config: Config = {
  path: "/api/learner-progress",
  rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
