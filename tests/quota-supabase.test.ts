// The Supabase quota store used on Cloudflare: one RPC per rule, server key only, and a counter outage never blocks users.
import { afterEach, describe, expect, it, vi } from "vitest";
import { blobsQuotaStore, consumeQuota, quotaRules, setPlatformQuotaStore, supabaseQuotaStore } from "../netlify/lib/quota";

const env = { SUPABASE_URL: "https://ref.supabase.co/", SUPABASE_SERVICE_ROLE_KEY: "service-key", QUOTA_SALT: "salt" };

afterEach(() => setPlatformQuotaStore(null));

describe("Supabase quota store", () => {
  it("is off without the server key", () => {
    expect(supabaseQuotaStore({ SUPABASE_URL: env.SUPABASE_URL })).toBeNull();
  });

  it("calls the atomic function with the key and limit, using the service key", async () => {
    const fetchImpl = vi.fn(async () => new Response("true", { status: 200 }));
    const store = supabaseQuotaStore(env, fetchImpl as unknown as typeof fetch)!;
    const result = await consumeQuota(store, quotaRules("203.0.113.9", env, new Date("2026-12-10T05:00:00Z")));
    expect(result).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://ref.supabase.co/rest/v1/rpc/interviewmate_bump_quota");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer service-key");
    const body = JSON.parse(String(init.body));
    expect(body.p_key).toMatch(/^2026-12-10\/v\/[0-9a-f]{24}$/);
    expect(body.p_key).not.toContain("203.0.113.9");
    expect(body.p_limit).toBe(150);
  });

  it("reports the limit when the database says no", async () => {
    const fetchImpl = vi.fn(async () => new Response("false", { status: 200 }));
    const result = await consumeQuota(supabaseQuotaStore(env, fetchImpl as unknown as typeof fetch), quotaRules("1.1.1.1", env));
    expect(result).toEqual({ ok: false, label: "visitor", limit: 150 });
  });

  it("lets the request through (degraded) if the counter is down", async () => {
    const fetchImpl = vi.fn(async () => new Response("oops", { status: 503 }));
    const result = await consumeQuota(supabaseQuotaStore(env, fetchImpl as unknown as typeof fetch), quotaRules("1.1.1.1", env));
    expect(result).toEqual({ ok: true, degraded: true });
  });

  it("a host can supply its own store instead of Netlify Blobs", async () => {
    const store = supabaseQuotaStore(env, vi.fn() as unknown as typeof fetch);
    setPlatformQuotaStore(() => store);
    expect(await blobsQuotaStore()).toBe(store);
  });
});
