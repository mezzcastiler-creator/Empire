// POST /api/coach: the AI interview coach.
//   { action: "questions", role, type, difficulty, count, avoid[] }  -> fresh practice questions
//   { action: "evaluate", role, type, difficulty, question, answer } -> feedback on one answer
// Practice questions are general, so no resume or profile is involved. The answer is cleaned of
// contact details in the browser first. Nothing is stored or logged here.

import type { Config, Context } from "@netlify/functions";
import { GoogleGenAI } from "@google/genai";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { modelList } from "../lib/gemini";
import { evaluateCoachAnswer, generateCoachQuestions, validateCoachRequest } from "../lib/coach";
import { QUOTA_MESSAGES, blobsQuotaStore, consumeQuota, dayKey, hashIp, quotaRules, type QuotaRule } from "../lib/quota";
import type { GenerateLike } from "../lib/copilot";
import { settingsPlace } from "../lib/hosting";

/** Coach answers count against their own per-visitor allowance and the site-wide AI allowance. */
export function coachQuotaRules(ip: string, env: Record<string, string | undefined>, date = new Date()): QuotaRule[] {
  const salt = env.QUOTA_SALT || env.GEMINI_API_KEY?.slice(-8) || "interviewmate";
  const perVisitor = Number(env.COACH_DAILY_LIMIT_PER_VISITOR ?? 40);
  const site = quotaRules(ip, env, date).filter((rule) => rule.label === "site");
  return [{ key: `${dayKey(date)}/coach/${hashIp(ip, salt)}`, limit: Number.isFinite(perVisitor) && perVisitor > 0 ? perVisitor : 40, label: "visitor" }, ...site];
}

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);

  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`coach:${ip}`, 30, 10 * 60 * 1000)) {
    return json({ code: "too_many_requests", error: "That's a lot of practice in a few minutes. Take a short break and try again in a few minutes." }, 429);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return json({ code: "not_configured", error: `The AI coach isn't connected on this site yet. The quick check below still works. (Site owner: add GEMINI_API_KEY in ${settingsPlace()}.)` }, 503);
  }

  const raw = await req.text();
  if (raw.length > 20_000) return json({ code: "bad_request", error: "Request is too large." }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ code: "bad_request", error: "Invalid JSON." }, 400);
  }
  const parsed = validateCoachRequest(body);
  if (!parsed.ok) return json({ code: "bad_request", error: parsed.error }, 400);

  // On Gemini's free tier Google may use what is sent to improve its products. The coach only
  // runs there after the page has shown that notice (and has removed contact details).
  const tier = process.env.GEMINI_TIER === "paid" ? "paid" : "free";
  if (tier === "free" && !parsed.value.freeTierNotice) {
    return json({ code: "privacy_restricted", error: "Please read and accept the short AI notice before using the AI coach." }, 400);
  }

  // Invalid requests do not use up anyone's daily allowance.
  const quota = await consumeQuota(await blobsQuotaStore(), coachQuotaRules(ip, process.env));
  if (!quota.ok) {
    return json({ code: "too_many_requests", error: quota.label === "visitor" ? "You've used today's AI coach answers on this device. The quick check still works, and the AI resets at 8 AM Philippine time." : QUOTA_MESSAGES.site }, 429);
  }

  const options = {
    client: new GoogleGenAI({ apiKey }) as unknown as GenerateLike,
    models: modelList(process.env.GEMINI_MODEL),
    thinkingLevel: process.env.GEMINI_COACH_THINKING_LEVEL ?? "LOW",
    log: (message: string) => console.warn(`[coach:${parsed.value.action}] ${message}`),
  };

  if (parsed.value.action === "questions") {
    const result = await generateCoachQuestions(parsed.value, options);
    if (!result.ok) return json({ code: result.code, error: result.message }, result.code === "rate_limited" ? 429 : 502);
    return json({ questions: result.value, model: result.model, tier });
  }
  const result = await evaluateCoachAnswer(parsed.value, options);
  if (!result.ok) return json({ code: result.code, error: result.message }, result.code === "rate_limited" ? 429 : 502);
  return json({ evaluation: { ...result.value, source: "ai", model: result.model }, tier });
};

// Platform rate limit (works on Netlify's free plan): 12 coach calls per minute per visitor IP.
export const config: Config = {
  path: "/api/coach",
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
