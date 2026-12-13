// GCash QR endpoints, end to end with a fake network: a member can only send a Ref. No. for
// themselves at the server's price, payments open only when someone can review them and members
// have a contact email, and only a listed admin can list, review or refund payments.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatReference, isValidReference, normalizeReference, referenceProblem } from "../shared/manual-pay";
import { gcashPaymentsStatus } from "../netlify/lib/payments";
import { supportEmail } from "../netlify/lib/support";

const SUPA = "https://abcd1234.supabase.co";
const MEMBER = "11111111-1111-4111-8111-111111111111";
const PAYMENT = "22222222-2222-4222-8222-222222222222";
const REQUEST = "33333333-3333-4333-8333-333333333333";

interface Net { user?: string | null; admin?: boolean; anyAdmin?: boolean; submit?: string; review?: string; refund?: string; list?: unknown[]; rows?: unknown[] }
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
    if (url.endsWith("/rpc/interviewmate_refund_manual_payment")) return reply(200, net.refund ?? "refunded");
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
  vi.stubEnv("SUPABASE_URL", SUPA);
  vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-key");
  vi.stubEnv("VITE_SUPABASE_URL", SUPA);
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("VITE_SUPPORT_EMAIL", "help@example.test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("GCash Ref. No.", () => {
  it("cleans spaces and dashes and accepts exactly 13 digits, as the database does", () => {
    expect(normalizeReference(" 1234 567-890123 ")).toBe("1234567890123");
    expect(isValidReference("1234567890123")).toBe(true);
    expect(isValidReference("123456789012")).toBe(false);
    expect(isValidReference("12345678901234")).toBe(false);
    expect(isValidReference("AB12345678901")).toBe(false);
    expect(isValidReference("")).toBe(false);
  });

  it("explains each kind of mistake in plain words", () => {
    expect(referenceProblem("1234 567 890123")).toBeNull();
    expect(referenceProblem("1234-567-890123")).toBeNull();
    expect(referenceProblem("  ")).toMatch(/Type the Ref\. No\./);
    expect(referenceProblem("Ref No. 1234567890123")).toMatch(/numbers only/);
    expect(referenceProblem("12345")).toMatch(/13 numbers\. You typed 5/);
    expect(referenceProblem("12345678901234")).toMatch(/You typed 14/);
  });

  it("groups 13 digits the way the GCash receipt does", () => {
    expect(formatReference("1234567890123")).toBe("1234 567 890123");
    expect(formatReference("AB12")).toBe("AB12");
  });
});

describe("when GCash payments open", () => {
  const admin = { url: SUPA, anonKey: "anon-key", serviceKey: "service-key" };
  const env = { VITE_SUPABASE_URL: SUPA, VITE_SUPABASE_ANON_KEY: "anon-key", VITE_SUPPORT_EMAIL: "help@example.test" };

  it("opens only with accounts, the QR, a support email and an admin", async () => {
    fakeNetwork({ anyAdmin: true });
    expect(await gcashPaymentsStatus(admin as never, env)).toEqual({ open: true, gaps: [] });
  });

  it("lists every missing piece, and treats a bad email as missing", async () => {
    fakeNetwork({ anyAdmin: false });
    const status = await gcashPaymentsStatus(admin as never, { ...env, VITE_SUPPORT_EMAIL: "not an email" }, { id: "gcash", label: "GCash", image: "", accountName: "" });
    expect(status.open).toBe(false);
    expect(status.gaps.sort()).toEqual(["admin", "qr", "support"]);
    expect((await gcashPaymentsStatus(null, {})).gaps).toContain("accounts");
  });

  it("reads the support email strictly", () => {
    expect(supportEmail({ VITE_SUPPORT_EMAIL: " help@example.test " })).toBe("help@example.test");
    expect(supportEmail({ VITE_SUPPORT_EMAIL: "help@localhost" })).toBeNull();
    expect(supportEmail({ VITE_SUPPORT_EMAIL: "<script>@x.com" })).toBeNull();
    expect(supportEmail({})).toBeNull();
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
    expect((await post({ planId: "pro-monthly", method: "bank", reference: "1234567890123" })).status).toBe(400);
    expect((await post({ planId: "pro-monthly", method: "gcash", reference: "Ref no. 12" })).status).toBe(400);
    expect((await post({ planId: "pro-monthly", method: "gcash", reference: "123456789012" })).status).toBe(400);
    const tooLong = await post({ planId: "pro-monthly", method: "gcash", reference: "12345678901234" });
    expect(tooLong.status).toBe(400);
    expect(tooLong.data.error).toMatch(/13 numbers/);
    expect(calls.some((c) => c.url.includes("/rpc/"))).toBe(false);
  });

  it("needs a signed-in member and a same-site request", async () => {
    fakeNetwork({ user: null });
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-monthly", method: "gcash", reference: "1234567890123" } }))).status).toBe(401);
    fakeNetwork();
    expect((await call("manual-payment", request("/api/manual-payment", { method: "POST", origin: "https://evil.test", body: {} }))).status).toBe(403);
  });

  it("accepts a Ref. No. without a method, since GCash is the only one", async () => {
    const { calls } = fakeNetwork();
    const res = await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-annual", reference: "1234-567-890123" } }));
    expect(res.status).toBe(201);
    expect(calls.find((c) => c.url.endsWith("/rpc/interviewmate_submit_manual_payment"))?.body).toMatchObject({ p_method: "gcash", p_amount: 3990 });
  });

  it("stays closed without a support email, so nobody pays with no one to ask", async () => {
    vi.stubEnv("VITE_SUPPORT_EMAIL", "");
    const { calls } = fakeNetwork();
    const res = await call("manual-payment", request("/api/manual-payment", { method: "POST", body: { planId: "pro-monthly", method: "gcash", reference: "1234567890123" } }));
    expect(res.status).toBe(503);
    expect(calls.some((c) => c.url.includes("submit_manual_payment"))).toBe(false);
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
    fakeNetwork({ submit: "too_many_today" });
    const today = await call("manual-payment", request("/api/manual-payment", { method: "POST", body }));
    expect(today.status).toBe(429);
    expect(today.data.error).toMatch(/10 references today/);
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
    expect(calls.find((c) => c.url.endsWith("/rpc/interviewmate_list_manual_payments"))?.body).toEqual({ p_admin_id: MEMBER, p_status: "all", p_limit: 100, p_search: null });
    expect((await call("admin-payments", request("/api/admin-payments?status=everything"))).status).toBe(400);
    expect((await call("admin-payments", request("/api/admin-payments?status=refunded"))).status).toBe(200);
  });

  it("searches by Ref. No. or email, keeping only characters those can contain", async () => {
    const { calls } = fakeNetwork({ admin: true });
    await call("admin-payments", request(`/api/admin-payments?status=all&q=${encodeURIComponent("1234 567'; drop table--")}`));
    expect(calls.find((c) => c.url.endsWith("/rpc/interviewmate_list_manual_payments"))?.body).toMatchObject({ p_search: "1234 567 drop table--" });
  });

  it("records a refund only with a request id, whole pesos and a day count in range", async () => {
    const { calls } = fakeNetwork({ admin: true });
    const refund = (extra: Record<string, unknown>) => call("admin-payments", request("/api/admin-payments", { method: "POST", body: { id: PAYMENT, action: "refund", requestId: REQUEST, refundPhp: 399, ...extra } }));
    const ok = await refund({ removeDays: 0, note: "Sent back by GCash" });
    expect(ok.status).toBe(200);
    expect(calls.find((c) => c.url.endsWith("/rpc/interviewmate_refund_manual_payment"))?.body).toEqual({
      p_admin_id: MEMBER, p_request_id: REQUEST, p_payment_id: PAYMENT, p_refund_php: 399, p_remove_days: 0, p_note: "Sent back by GCash",
    });
    expect((await refund({ requestId: "nope" })).status).toBe(400);
    expect((await refund({ refundPhp: 0 })).status).toBe(400);
    expect((await refund({ refundPhp: 1.5 })).status).toBe(400);
    expect((await refund({ removeDays: -1 })).status).toBe(400);
    expect((await refund({ removeDays: 400 })).status).toBe(400);
  });

  it("explains refunds the database refuses", async () => {
    const body = { id: PAYMENT, action: "refund", requestId: REQUEST, refundPhp: 399 };
    for (const [result, status, words] of [["already_recorded", 409, /already recorded/], ["too_much", 409, /more than/], ["no_grant", 409, /before v3\.14/], ["not_approved", 409, /Only approved/], ["partially_refunded", 200, /Partial refund/]] as const) {
      fakeNetwork({ admin: true, refund: result });
      const res = await call("admin-payments", request("/api/admin-payments", { method: "POST", body }));
      expect(res.status).toBe(status);
      expect(JSON.stringify(res.data)).toMatch(words);
    }
  });

  it("explains that an owner can't approve their own payment", async () => {
    fakeNetwork({ admin: true, review: "own_payment" });
    const res = await call("admin-payments", request("/api/admin-payments", { method: "POST", body: { id: PAYMENT, action: "approve" } }));
    expect(res.status).toBe(409);
    expect(res.data.error).toMatch(/your own account/);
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
  type Plans = { plans: Record<string, { amountPhp: number; days: number }>; renewal: string; payment: { method: string; ready: boolean }; support: { email: string | null } };
  const plans = async () => {
    const handler = (await import("../netlify/functions/billing-plans.mts")).default as (req: Request, context?: { ip?: string }) => Promise<Response>;
    const res = await handler(new Request("https://site.test/api/billing-plans"), { ip: `ip-${Math.random()}` });
    return res.json() as Promise<Plans>;
  };

  it("gives the server's prices, manual renewal, GCash only and the support email", async () => {
    vi.stubEnv("BILLING_PRO_ANNUAL_PHP", "3500");
    fakeNetwork({ anyAdmin: true });
    const data = await plans();
    expect(data.plans).toEqual({ "pro-monthly": { amountPhp: 399, days: 30 }, "pro-annual": { amountPhp: 3500, days: 365 } });
    expect(data.renewal).toBe("manual");
    expect(data.payment).toEqual({ method: "gcash", ready: true });
    expect(data.support).toEqual({ email: "help@example.test" });
    expect(JSON.stringify(data)).not.toMatch(/paymongo|checkout|maya|bank|09\d{9}/i);
  });

  it("keeps payments closed while no admin exists", async () => {
    fakeNetwork({ anyAdmin: false });
    expect((await plans()).payment.ready).toBe(false);
  });

  it("keeps payments closed without a support email", async () => {
    vi.stubEnv("VITE_SUPPORT_EMAIL", "");
    fakeNetwork({ anyAdmin: true });
    const data = await plans();
    expect(data.payment.ready).toBe(false);
    expect(data.support.email).toBeNull();
  });

  it("never switches to another provider when old PayMongo keys are still set", async () => {
    vi.stubEnv("PAYMONGO_SECRET_KEY", "sk_test_leftover");
    vi.stubEnv("PAYMONGO_WEBHOOK_SECRET", "whsk_leftover");
    const { calls } = fakeNetwork({ anyAdmin: true });
    const data = await plans();
    expect(data.payment.method).toBe("gcash");
    expect(JSON.stringify(data)).not.toMatch(/paymongo|checkout|sk_test/i);
    expect(calls.some((c) => c.url.includes("paymongo"))).toBe(false);
  });
});
