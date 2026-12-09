// POST /api/fetch-page: reads a public job posting or profile page and returns its text.
// Nothing is stored.

import type { Config, Context } from "@netlify/functions";
import { LIMITS } from "../../shared/types";
import { fetchPage } from "../lib/fetch-page";
import { isSameOrigin, json, throttle } from "../lib/guard";

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);

  const ip = context.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`fetch:${ip}`, 30, 10 * 60 * 1000)) {
    return json({ ok: false, reason: "network", message: "Too many link checks from this device. Please wait a few minutes." }, 429);
  }

  const raw = await req.text();
  if (raw.length > 4096) return json({ ok: false, reason: "too_large", message: "Request is too large." }, 413);
  let body: { url?: unknown; kind?: unknown };
  try {
    body = JSON.parse(raw) as { url?: unknown; kind?: unknown };
  } catch {
    return json({ ok: false, reason: "invalid_url", message: "Invalid request." }, 400);
  }
  const url = typeof body.url === "string" ? body.url.slice(0, 2000) : "";
  const kind = body.kind === "profile" ? "profile" : "job";
  const result = await fetchPage(url, kind, kind === "job" ? LIMITS.jobChars : LIMITS.extraChars);
  return json(result);
};

export const config: Config = {
  path: "/api/fetch-page",
};
