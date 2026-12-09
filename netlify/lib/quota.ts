// Abuse prevention that survives across serverless instances.
//
// Layers (see docs/SECURITY.md):
//  1. Netlify's platform rate limiting, declared in each AI function's config (per IP, per minute).
//  2. Daily quotas stored in Netlify Blobs: one per visitor (hashed IP) and one for the whole site.
//     They protect the free Gemini quota from being drained by a single person or a bot.
//  3. A small in-memory burst limiter (guard.ts) as a last line inside a warm instance.
// IP addresses are never stored: only a salted SHA-256 hash, inside a key that expires with the day.

import { createHash } from "node:crypto";

export interface QuotaStore {
  read(key: string): Promise<{ count: number; etag?: string } | null>;
  /** Conditional write. Returns false if someone else wrote first (retry). */
  write(key: string, count: number, etag: string | undefined): Promise<boolean>;
}

export interface QuotaRule {
  key: string;
  limit: number;
  label: "visitor" | "site";
}

export type QuotaResult = { ok: true } | { ok: false; label: "visitor" | "site"; limit: number } | { ok: true; degraded: true };

export function dayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10); // UTC day
}

export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

export function quotaRules(ip: string, env: Record<string, string | undefined>, date = new Date()): QuotaRule[] {
  const day = dayKey(date);
  const perVisitor = Number(env.AI_DAILY_LIMIT_PER_VISITOR ?? 150);
  const perSite = Number(env.AI_DAILY_LIMIT_SITE ?? 1000);
  const salt = env.QUOTA_SALT || env.GEMINI_API_KEY?.slice(-8) || "interviewmate";
  return [
    { key: `${day}/v/${hashIp(ip, salt)}`, limit: perVisitor, label: "visitor" },
    { key: `${day}/site`, limit: perSite, label: "site" },
  ];
}

async function bump(store: QuotaStore, rule: QuotaRule): Promise<boolean> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const cur = await store.read(rule.key);
    const count = cur?.count ?? 0;
    if (count >= rule.limit) return false;
    if (await store.write(rule.key, count + 1, cur?.etag)) return true;
  }
  // Heavy contention: allow rather than block a real user. Platform rate limits still apply.
  return true;
}

/**
 * Counts one AI request against each rule. If the quota store is unreachable the request is allowed
 * ("degraded"), so an outage of the counter never takes the product down; platform rate limits still apply.
 */
export async function consumeQuota(store: QuotaStore | null, rules: QuotaRule[]): Promise<QuotaResult> {
  if (!store) return { ok: true, degraded: true };
  try {
    for (const rule of rules) {
      if (!(await bump(store, rule))) return { ok: false, label: rule.label, limit: rule.limit };
    }
    return { ok: true };
  } catch {
    return { ok: true, degraded: true };
  }
}

/** Netlify Blobs adapter. Returns null outside Netlify (e.g. tests) so callers degrade gracefully. */
export async function blobsQuotaStore(): Promise<QuotaStore | null> {
  try {
    const { getStore } = await import("@netlify/blobs");
    const store = getStore({ name: "ai-quota", consistency: "strong" });
    return {
      async read(key) {
        const r = await store.getWithMetadata(key, { type: "json" });
        if (!r) return null;
        const count = typeof (r.data as { count?: unknown })?.count === "number" ? (r.data as { count: number }).count : 0;
        return { count, etag: r.etag };
      },
      async write(key, count, etag) {
        const res = await store.setJSON(key, { count }, etag ? { onlyIfMatch: etag } : { onlyIfNew: true });
        return res.modified;
      },
    };
  } catch {
    return null;
  }
}

export const QUOTA_MESSAGES = {
  visitor: "You've reached today's limit of AI answers on this site. It resets at 8 AM Philippine time (midnight UTC).",
  site: "This site has reached its daily AI limit, which protects the free AI quota. Please try again tomorrow.",
};
