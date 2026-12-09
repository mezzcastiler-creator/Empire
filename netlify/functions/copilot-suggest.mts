// POST /api/copilot-suggest: one short, evidence-checked answer for a live interview question.
// Nothing is stored or logged: no audio, no transcript, no profile.

import type { Config, Context } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { modelList } from "../lib/gemini";
import { canUseFreeTierCopilot, suggestAnswer, validateCopilotRequest, type GenerateLike } from "../lib/copilot";
import { QUOTA_MESSAGES, blobsQuotaStore, consumeQuota, quotaRules } from "../lib/quota";
import { requireActivePro } from "../lib/membership";

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);

  const ip = context.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`copilot:${ip}`, 20, 60 * 1000)) {
    return json({ code: "too_many_requests", error: "Too many answers requested in a short time. Please wait a minute." }, 429);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ code: "not_configured", error: "The AI service isn't configured on this site yet." }, 503);

  const raw = await req.text();
  if (raw.length > 60_000) return json({ code: "bad_request", error: "Request is too large." }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ code: "bad_request", error: "Invalid JSON." }, 400);
  }
  const parsed = validateCopilotRequest(body);
  if (!parsed.ok) return json({ code: "bad_request", error: parsed.error }, 400);

  const safeDemo = canUseFreeTierCopilot(parsed.value);
  if (process.env.GEMINI_TIER !== "paid" && !safeDemo) {
    return json({
      code: "privacy_restricted",
      error: "Generative AI for custom profiles is not enabled on this site in free mode. Use the browser-based local practice coach, or ask the site owner to configure paid AI.",
    }, 403);
  }
  if (process.env.GEMINI_TIER === "paid" && !safeDemo) {
    const membership = await requireActivePro(req);
    if (!membership.ok) return json({ code: "subscription_required", error: membership.message }, 403);
  }

  // Invalid requests must not consume a visitor's daily AI allowance.
  const quota = await consumeQuota(await blobsQuotaStore(), quotaRules(ip, process.env));
  if (!quota.ok) return json({ code: "too_many_requests", error: QUOTA_MESSAGES[quota.label] }, 429);

  const result = await suggestAnswer(parsed.value, {
    client: new GoogleGenAI({ apiKey }) as unknown as GenerateLike,
    models: modelList(process.env.GEMINI_MODEL),
    // Live answers default to the fastest thinking level (LOW). Override with GEMINI_LIVE_THINKING_LEVEL.
    thinkingLevel: process.env.GEMINI_LIVE_THINKING_LEVEL ?? "LOW",
    log: (m) => console.warn(`[copilot] ${m}`),
  });
  if (!result.ok) return json({ code: result.code, error: result.message }, result.code === "rate_limited" ? 429 : 502);
  return json({ suggestion: result.suggestion, model: result.model });
};

// Platform rate limit (works on Netlify's free plan): 20 answers per minute per visitor IP.
export const config: Config = {
  path: "/api/copilot-suggest",
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
