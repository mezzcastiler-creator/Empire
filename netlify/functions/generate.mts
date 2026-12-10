// POST /api/generate: runs one AI generation stage and streams the result as NDJSON.

import type { Config, Context } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";
import { isSameOrigin, json, throttle, validateGenerateRequest } from "../lib/guard";
import { modelList, streamGeneration, type GenAiLike } from "../lib/gemini";
import { QUOTA_MESSAGES, blobsQuotaStore, consumeQuota, quotaRules } from "../lib/quota";
import { requireActivePro } from "../lib/membership";
import { settingsPlace } from "../lib/hosting";

const MAX_BODY_BYTES = 200_000;

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);

  const ip = context.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`gen:${ip}`, 16, 10 * 60 * 1000)) {
    return json({ code: "too_many_requests", error: "Too many requests from this device. Please wait a few minutes." }, 429);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return json(
      { code: "not_configured", error: `The AI service is not configured yet. The site owner must add GEMINI_API_KEY in ${settingsPlace()}.` },
      503,
    );
  }
  if (process.env.GEMINI_TIER !== "paid") {
    return json({
      code: "privacy_restricted",
      error: "Generative AI is not enabled for personal profiles on this site in free mode. Use InterviewMate’s private local profile organiser and practice preparation tools, or ask the site owner to configure paid AI.",
    }, 403);
  }
  const membership = await requireActivePro(req);
  if (!membership.ok) return json({ code: "subscription_required", error: membership.message }, 403);

  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return json({ code: "bad_request", error: "Request is too large." }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ code: "bad_request", error: "Invalid JSON." }, 400);
  }

  const parsed = validateGenerateRequest(body);
  if (!parsed.ok) return json({ code: "bad_request", error: parsed.error }, 400);

  // Invalid requests must not consume a visitor's daily AI allowance.
  const quota = await consumeQuota(await blobsQuotaStore(), quotaRules(ip, process.env));
  if (!quota.ok) return json({ code: "too_many_requests", error: QUOTA_MESSAGES[quota.label] }, 429);

  const client = new GoogleGenAI({ apiKey }) as unknown as GenAiLike;
  const stream = streamGeneration(parsed.value, {
    client,
    models: modelList(process.env.GEMINI_MODEL),
    thinkingLevel: process.env.GEMINI_THINKING_LEVEL || undefined,
    // Never log request content: it contains personal career information.
    log: (msg) => console.warn(`[generate:${parsed.value.stage}] ${msg}`),
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
};

// Platform rate limit (works on Netlify's free plan): 10 generations per minute per visitor IP.
export const config: Config = {
  path: "/api/generate",
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
