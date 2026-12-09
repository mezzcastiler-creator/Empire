import type { Config } from "@netlify/functions";
import { json, isSameOrigin, throttle } from "../lib/guard";
import { requireActivePro } from "../lib/membership";
import { TRACKS, TOOLKIT } from "../lib/academy/catalog";
import { FULL_STUDIO } from "../lib/studio/content";

export default async (req: Request) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Sign in and activate InterviewMate Pro to open the full Academy." }, 401);
  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`academy-content:${ip}`, 20, 60 * 1000)) return json({ error: "Too many Academy requests. Please wait a moment." }, 429);
  const membership = await requireActivePro(req);
  if (!membership.ok) return json({ error: membership.message, code: "subscription_required" }, 403);
  return json({ tracks: TRACKS, toolkit: TOOLKIT, studio: FULL_STUDIO, access: "pro" });
};

export const config: Config = {
  path: "/api/academy-content",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
