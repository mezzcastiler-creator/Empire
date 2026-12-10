// End-to-end checks of the payment endpoints themselves (not only the helper functions):
// the webhook handler, the Pro gate used by paid features, and the membership status endpoint.
// The network is replaced by a fake, so nothing here talks to PayMongo or Supabase.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { signPaymongoBody } from "../netlify/lib/paymongo";

const SECRET = "whsk_test_secret";
const USER = "11111111-1111-4111-8111-111111111111";
const SUPA = "https://abcd1234.supabase.co";
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function paidEvent(eventId = "evt_paid_1") {
  return JSON.stringify({
    data: {
      id: eventId,
      attributes: {
        type: "checkout_session.payment.paid",
        livemode: false,
        data: {
          id: "cs_123",
          attributes: {
            metadata: { user_id: USER, plan_id: "pro-monthly", expected_amount: "39900" },
            payment_intent: { id: "pi_123", attributes: { amount: 39900, currency: "PHP" } },
            payments: [{ id: "pay_123", attributes: { status: "paid", amount: 39900, currency: "PHP", source: { type: "gcash" } } }],
          },
        },
      },
    },
  });
}

beforeEach(() => {
  vi.stubEnv("PAYMONGO_SECRET_KEY", "sk_test_fake");
  vi.stubEnv("PAYMONGO_WEBHOOK_SECRET", SECRET);
  vi.stubEnv("SUPABASE_URL", SUPA);
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function webhook(body: string, header: string | null, rpcReply: Response | Error = json(200, true)) {
  const fetchMock = vi.fn(async () => { if (rpcReply instanceof Error) throw rpcReply; return rpcReply.clone(); });
  vi.stubGlobal("fetch", fetchMock);
  const handler = (await import("../netlify/functions/paymongo-webhook.mts")).default;
  const req = new Request("https://site.test/api/paymongo-webhook", { method: "POST", body, headers: header ? { "paymongo-signature": header } : {} });
  const res = await handler(req);
  return { res, data: await res.json(), fetchMock };
}

describe("POST /api/paymongo-webhook", () => {
  it("activates through the database function for a correctly signed paid event", async () => {
    const body = paidEvent();
    const { res, data, fetchMock } = await webhook(body, signPaymongoBody(body, SECRET, false));
    expect(res.status).toBe(200);
    expect(data).toEqual({ received: true, applied: true });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${SUPA}/rest/v1/rpc/interviewmate_record_payment`);
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer service-key");
    expect(JSON.parse(String(init.body))).toMatchObject({ p_user_id: USER, p_plan_id: "pro-monthly", p_amount: 39900, p_period_days: 30, p_payment_method: "gcash" });
  });

  it("rejects an invalid signature and never touches the database", async () => {
    const body = paidEvent();
    const { res, fetchMock } = await webhook(body, signPaymongoBody(body, "whsk_wrong", false));
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a missing signature header", async () => {
    const { res, fetchMock } = await webhook(paidEvent(), null);
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a duplicate delivery is acknowledged but not applied twice", async () => {
    const body = paidEvent();
    const { res, data } = await webhook(body, signPaymongoBody(body, SECRET, false), json(200, false));
    expect(res.status).toBe(200);
    expect(data).toEqual({ received: true, applied: false });
  });

  it("asks PayMongo to retry when the database is unavailable", async () => {
    const body = paidEvent();
    const { res } = await webhook(body, signPaymongoBody(body, SECRET, false), new TypeError("network"));
    expect(res.status).toBe(500);
  });

  it("refuses to run when the secrets are missing", async () => {
    vi.stubEnv("PAYMONGO_WEBHOOK_SECRET", "");
    const body = paidEvent();
    const { res } = await webhook(body, signPaymongoBody(body, SECRET, false));
    expect(res.status).toBe(503);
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
