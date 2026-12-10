// Pay by QR endpoints, end to end with a fake network: a member can only send a reference for
// themselves at the server's price, and only a listed admin can list or review payments.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isValidReference, normalizeReference } from "../shared/manual-pay";

const SUPA = "https://abcd1234.supabase.co";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const PAYMENT = "22222222-2222-4222-8222-222222222222";
let enabled = ["gcash"];

vi.mock("../shared/manual-pay", async (original) => {
  const real = await original<typeof import("../shared/manual-pay")>();
  return { ...real, enabledQrMethods: () => real.QR_METHODS.filter((method) => enabled.includes(method.id)).map((method) => ({ ...method, image: `/pay/${method.id}.jpg` })) };
});

interface Net { user?: string | null; admin?: boolean; anyAdmin?: boolean; submit?: string; review?: string; list?: unknown[]; rows?: unknown[] }
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function fakeNetwork(net: Net = {}) {
  const calls: Array<{ url: string; body: unknown; auth: string | null }> = [];
  const impl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const headers = new Headers(init?.headers);
    calls.push({ url, body: init?.body ? JSON.parse(String(init.body)) : null, auth: headers.get("authorization") });
    if (url.endsWith("/auth/v1/user")) return net.user === null ? reply(401, {}) : reply(200, { id: net.user ?? MEMBER, email: "member@example.test" });
    if (url.endsWith("/rpc/interviewmate_is_site_admin")) return reply(200, net.admin ?? false);
    if (url.endsWith("/rpc/interviewmate_submit_manual_payment")) return reply(200, net.submit ?? "submitted");
    if (url.endsWith("/rpc/interviewmate_review_manual_payment")) return reply(200, net.review ?? "approved");
    if (url.endsWith("/rpc/interviewmate_list_manual_payments")) return reply(200, net.list ?? []);
    if (url.includes("/rest/v1/manual_payments")) return reply(200, net.rows ?? []);
    if (url.includes("/rest/v1/site_admins")) return reply(200, net.anyAdmin === false ? [] : [{ user_id: "owner" }]);
    return reply(404, {});
  });
  vi.stubGlobal("fetch", impl);
  return { calls, impl };
}

const request = (path: string, init: { method?: string; body?: unknown; origin?: string | null; token?: string | null } = {}) => {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (init.origin !== null) headers.origin = init.origin ?? "https://site.test";
  if (init.token !== null) headers.authorization = `Bearer ${init.token ?? "member-token"}`;
  return new Request(`https://site.test${path}`, { method: init.method ?? "GET", headers, body: init.body === undefined ? undefined : JSON.stringify(init.body) });
};

async function call(file: "manual-payment" | "admin-payments", req: Request) {
  const handler = (await import(`../netlify/functions/${file}.mts`)).default as (req: Request, context?: { ip?: string }) => Promise<Response>;
  const res = await handler(req, { ip: `ip-${Math.random()}` });
  return { status: res.status, data: await res.json() };
}

beforeEach(async () => {
  (await import("../netlify/lib/supabase-admin")).resetSiteAdminCache();
  enabled = ["gcash"];
  vi.stubEnv("SUPABASE_URL", SUPA);
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("reference numbers", () => {
  it("cleans spaces and dashes and accepts only letters and digits", () => {
    expect(normalizeReference(" 1234 567-890123 ")).toBe("1234567890123");
    expect(normalizeReference("ab12cd34")).toBe("AB12CD34");
    expect(isValidReference("1234567890123")).toBe(true);
    expect(isValidReference("12345")).toBe(false);
    expect(isValidReference("REF.123456")).toBe(false);
    expect(isValidReference("A".repeat(33))).toBe(false);
  });
});

describe("/api/manual-payment", () => {
  it("records a reference at the server's price for the signed-in member only", async () => {
    vi.stubEnv("BILLING_PRO_MONTHLY_PHP", "450");
    const { calls } = fakeNetwork();
    const res = await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-monthly", method: "gcash", reference: "1234 567 890123", amountPhp: 1, userId: "someone-else" } }));
    expect(res.status).toBe(201);
    expect(res.data).toMatchObject({ status: "pending", amountPhp: 450, reference: "1234567890123" });
    const rpc = calls.find((c) => c.url.endsWith("/rpc/interviewmate_submit_manual_payment"));
    expect(rpc?.body).toEqual({ p_user_id: MEMBER, p_plan_id: "pro-monthly", p_amount: 450, p_method: "gcash", p_reference: "1234567890123" });
    expect(rpc?.auth).toBe("Bearer service-key");
  });

  it("refuses bad input before touching the database", async () => {
    const { calls } = fakeNetwork();
    const post = (body: unknown) => call("manual-payment", request("/api/manual-payment", { method: "POST", body }));
    expect((await post({ planId: "pro-lifetime", method: "gcash", reference: "1234567890123" })).status).toBe(400);
    expect((await post({ planId: "pro-monthly", method: "maya", reference: "1234567890123" })).status).toBe(400);
    expect((await post({ planId: "pro-monthly", method: "gcash", reference: "Ref no. 12" })).status).toBe(400);
    expect(calls.some((c) => c.url.includes("/rpc/"))).toBe(false);
  });

  it("needs a signed-in member and a same-site request", async () => {
    fakeNetwork({ user: null });
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-monthly", method: "gcash", reference: "1234567890123" } }))).status).toBe(401);
    fakeNetwork();
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", origin: "https://evil.test", body: {} }))).status).toBe(403);
  });

  it("says so when QR payments are not open", async () => {
    enabled = [];
    fakeNetwork();
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-monthly", method: "gcash", reference: "1234567890123" } }))).status).toBe(503);
  });

  it("stays closed until an admin exists, so nobody pays when no one can approve", async () => {
    const { calls } = fakeNetwork({ anyAdmin: false });
    const res = await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-monthly", method: "gcash", reference: "1234567890123" } }));
    expect(res.status).toBe(503);
    expect(calls.some((c) => c.url.includes("submit_manual_payment"))).toBe(false);
  });

  it("explains a reused reference and too many waiting payments", async () => {
    fakeNetwork({ submit: "duplicate" });
    const body = { planId: "pro-annual", method: "gcash", reference: "1234567890123" };
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", body }))).status).toBe(409);
    fakeNetwork({ submit: "too_many" });
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", body }))).status).toBe(429);
  });

  it("lists the member's own payments with their own token and says if they are an admin", async () => {
    const { calls } = fakeNetwork({ admin: true, rows: [{ id: PAYMENT, status: "pending" }] });
    const res = await call("manual-payment", request("/api/manual-payment"));
    expect(res.status).toBe(200);
    expect(res.data).toEqual({ payments: [{ id: PAYMENT, status: "pending" }], isAdmin: true });
    expect(calls.find((c) => c.url.includes("/rest/v1/manual_payments"))?.auth).toBe("Bearer member-token");
  });
});

describe("/api/admin-payments", () => {
  it("answers nobody but a listed admin", async () => {
    const { calls } = fakeNetwork({ admin: false });
    const res = await call("admin-payments", request("/api/admin-payments"));
    expect(res.status).toBe(403);
    expect(calls.some((c) => c.url.includes("list_manual_payments") || c.url.includes("review_manual_payment"))).toBe(false);
    fakeNetwork({ user: null });
    expect((await call("admin-payments", request("/api/admin-payments"))).status).toBe(401);
  });

  it("lists payments for an admin", async () => {
    const { calls } = fakeNetwork({ admin: true, list: [{ id: PAYMENT, member_email: "member@example.test" }] });
    const res = await call("admin-payments", request("/api/admin-payments?status=all"));
    expect(res.status).toBe(200);
    expect(res.data.payments).toHaveLength(1);
    expect(calls.find((c) => c.url.endsWith("/rpc/interviewmate_list_manual_payments"))?.body).toEqual({ p_admin_id: MEMBER, p_status: "all", p_limit: 100 });
    expect((await call("admin-payments", request("/api/admin-payments?status=everything"))).status).toBe(400);
  });

  it("reviews as the signed-in admin, never as an id from the request", async () => {
    const { calls } = fakeNetwork({ admin: true });
    const res = await call("admin-payments", request("/api/admin-payments", { method: "POST", body: { id: PAYMENT, action: "approve", p_admin_id: "someone-else" } }));
    expect(res.status).toBe(200);
    expect(calls.find((c) => c.url.endsWith("/rpc/interviewmate_review_manual_payment"))?.body).toEqual({ p_admin_id: MEMBER, p_id: PAYMENT, p_action: "approve", p_note: null });
  });

  it("refuses bad reviews and explains repeated ones", async () => {
    fakeNetwork({ admin: true });
    expect((await call("admin-payments", request("/api/admin-payments", { method: "POST", body: { id: "not-a-uuid", action: "approve" } }))).status).toBe(400);
    expect((await call("admin-payments", request("/api/admin-payments", { method: "POST", body: { id: PAYMENT, action: "delete" } }))).status).toBe(400);
    fakeNetwork({ admin: true, review: "already_approved" });
    expect((await call("admin-payments", request("/api/admin-payments", { method: "POST", body: { id: PAYMENT, action: "approve" } }))).status).toBe(409);
    expect((await call("admin-payments", request("/api/admin-payments", { method: "POST", origin: "https://evil.test", body: { id: PAYMENT, action: "approve" } }))).status).toBe(403);
  });
});

describe("/api/billing-plans", () => {
  const plans = async () => {
    const handler = (await import("../netlify/functions/billing-plans.mts")).default as (req: Request) => Promise<Response>;
    const res = await handler(new Request("https://site.test/api/billing-plans", { headers: { "x-nf-client-connection-ip": `ip-${Math.random()}` } }));
    return res.json() as Promise<{ checkoutReady: boolean; qr: { ready: boolean; methods: string[] } }>;
  };
  beforeEach(() => {
    vi.stubEnv("VITE_SUPABASE_URL", SUPA);
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  });

  it("opens QR only when a QR image is set and an admin exists", async () => {
    fakeNetwork({ anyAdmin: true });
    expect((await plans()).qr).toEqual({ ready: true, methods: ["gcash"] });
  });

  it("keeps QR closed while no admin exists, and says nothing about which methods", async () => {
    fakeNetwork({ anyAdmin: false });
    expect((await plans()).qr).toEqual({ ready: false, methods: [] });
  });

  it("keeps QR closed without QR images, without asking the database", async () => {
    enabled = [];
    const { calls } = fakeNetwork({ anyAdmin: true });
    expect((await plans()).qr.ready).toBe(false);
    expect(calls).toHaveLength(0);
  });
});
