// End-to-end checks of the membership endpoints themselves (not only the helper functions): the
// Pro gate used by paid features, the membership status endpoint, and proof that the removed
// PayMongo endpoints stay gone. The network is replaced by a fake, so nothing here talks to Supabase.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
const USER = "11111111-1111-4111-8111-111111111111";
const SUPA = "https://abcd1234.supabase.co";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", SUPA);
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("PayMongo is removed (GCash QR only)", () => {
  it("has no checkout or webhook endpoint, even if old PayMongo keys are still set", async () => {
    for (const file of ["create-checkout.mts", "paymongo-webhook.mts"]) {
      expect(existsSync(new URL(`../netlify/functions/${file}`, import.meta.url))).toBe(false);
    }
    expect(existsSync(new URL("../netlify/lib/paymongo.ts", import.meta.url))).toBe(false);
    vi.stubEnv("PAYMONGO_SECRET_KEY", "sk_live_left_over");
    vi.stubEnv("PAYMONGO_WEBHOOK_SECRET", "whsk_left_over");
    const { ROUTES, handleApi } = await import("../cloudflare/worker");
    expect(Object.keys(ROUTES).filter((path) => /checkout|paymongo/i.test(path))).toEqual([]);
    for (const path of ["/api/create-checkout", "/api/paymongo-webhook"]) {
      const res = await handleApi(new Request(`https://site.test${path}`, { method: "POST", body: "{}" }), {});
      expect(res.status).toBe(404);
    }
  });
});

function gateFetch(subscription: unknown[] | null, userOk = true) {
  return vi.fn(async (url: string) => {
    if (url.endsWith("/auth/v1/user")) return userOk ? json(200, { id: USER }) : json(401, { msg: "bad jwt" });
    if (url.includes("/rest/v1/subscriptions")) return subscription ? json(200, subscription) : json(500, {});
    return json(404, {});
  });
}
const signedIn = (path = "/api/generate") => new Request(`https://site.test${path}`, { headers: { authorization: "Bearer user-jwt", origin: "https://site.test", host: "site.test" } });
const future = new Date(Date.now() + 5 * 86_400_000).toISOString();
const past = new Date(Date.now() - 86_400_000).toISOString();

describe("Pro gate for paid features (requireActivePro)", () => {
  it("lets an active, unexpired member in", async () => {
    vi.stubGlobal("fetch", gateFetch([{ status: "active", current_period_end: future }]));
    const { requireActivePro } = await import("../netlify/lib/membership");
    expect(await requireActivePro(signedIn())).toEqual({ ok: true, userId: USER });
  });

  it("blocks a member whose paid period has ended", async () => {
    vi.stubGlobal("fetch", gateFetch([{ status: "active", current_period_end: past }]));
    const { requireActivePro } = await import("../netlify/lib/membership");
    expect((await requireActivePro(signedIn())).ok).toBe(false);
  });

  it("blocks cancelled (refunded) and never-paid accounts", async () => {
    const { requireActivePro } = await import("../netlify/lib/membership");
    vi.stubGlobal("fetch", gateFetch([{ status: "cancelled", current_period_end: future }]));
    expect((await requireActivePro(signedIn())).ok).toBe(false);
    vi.stubGlobal("fetch", gateFetch([]));
    expect((await requireActivePro(signedIn())).ok).toBe(false);
  });

  it("blocks a request with no sign-in or a forged token", async () => {
    const { requireActivePro } = await import("../netlify/lib/membership");
    vi.stubGlobal("fetch", gateFetch([{ status: "active", current_period_end: future }], false));
    expect((await requireActivePro(signedIn())).ok).toBe(false);
    expect((await requireActivePro(new Request("https://site.test/api/generate"))).ok).toBe(false);
  });

  it("fails closed when the membership database cannot be read", async () => {
    vi.stubGlobal("fetch", gateFetch(null));
    const { requireActivePro } = await import("../netlify/lib/membership");
    expect((await requireActivePro(signedIn())).ok).toBe(false);
  });
});

describe("GET /api/billing-status", () => {
  async function status(subscription: unknown[]) {
    vi.stubGlobal("fetch", gateFetch(subscription));
    const handler = (await import("../netlify/functions/billing-status.mts")).default;
    const req = new Request("https://site.test/api/billing-status", { headers: { authorization: "Bearer user-jwt", "sec-fetch-site": "same-origin", origin: "https://site.test", host: "site.test" } });
    const res = await handler(req);
    return { res, data: await res.json() };
  }

  it("reports an expired membership as inactive, with no plan", async () => {
    const { res, data } = await status([{ plan_id: "pro-annual", status: "active", current_period_end: past }]);
    expect(res.status).toBe(200);
    expect(data.status).toBe("inactive");
    expect(data.plan_id).toBeUndefined();
  });

  it("reports an active membership with its end date", async () => {
    const { data } = await status([{ plan_id: "pro-monthly", status: "active", current_period_end: future }]);
    expect(data).toMatchObject({ status: "active", plan_id: "pro-monthly", current_period_end: future });
  });
});
