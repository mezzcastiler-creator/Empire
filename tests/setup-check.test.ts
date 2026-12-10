// The owner self-check, run against stand-in Supabase and PayMongo responses.
import { describe, expect, it } from "vitest";
import { paymongoKeyMode, runSetupCheck, supabaseKeyKind } from "../netlify/lib/setup-check";

const SITE = "https://interviewmate-test.netlify.app";
const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.sig`;
const ANON = jwt("anon");
const SERVICE = jwt("service_role");

const GOOD_ENV = {
  VITE_SUPABASE_URL: "https://abcd1234.supabase.co",
  VITE_SUPABASE_ANON_KEY: ANON,
  SUPABASE_URL: "https://abcd1234.supabase.co",
  SUPABASE_ANON_KEY: ANON,
  SUPABASE_SERVICE_ROLE_KEY: SERVICE,
  PAYMONGO_SECRET_KEY: "sk_test_abc123",
  PAYMONGO_WEBHOOK_SECRET: "whsk_good",
};

interface Fake {
  settings?: { status: number; body?: unknown };
  subscriptions?: number;
  attempts?: number;
  history?: number;
  webhooks?: { status: number; body?: unknown };
  qrTable?: number;
  admins?: unknown[];
}

function fakeFetch(fake: Fake = {}) {
  const calls: string[] = [];
  const impl = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    const reply = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
    if (url.endsWith("/auth/v1/settings")) {
      const s = fake.settings ?? { status: 200, body: { disable_signup: false, mailer_autoconfirm: false, external: { email: true } } };
      return reply(s.status, s.body);
    }
    if (url.includes("/rest/v1/subscriptions")) return new Response(null, { status: fake.subscriptions ?? 200 });
    if (url.includes("/rest/v1/payment_attempts")) return new Response(null, { status: fake.attempts ?? 200 });
    if (url.includes("/rest/v1/interview_sessions")) return new Response(null, { status: fake.history ?? 200 });
    if (url.includes("/rest/v1/manual_payments")) return new Response(null, { status: fake.qrTable ?? 200 });
    if (url.includes("/rest/v1/site_admins")) return reply(200, fake.admins ?? [{ user_id: "owner" }]);
    if (url === "https://api.paymongo.com/v1/webhooks") {
      const w = fake.webhooks ?? {
        status: 200,
        body: { data: [{ attributes: { url: `${SITE}/api/paymongo-webhook`, status: "enabled", secret_key: "whsk_good", events: ["checkout_session.payment.paid", "payment.failed", "payment.refund.updated"] } }] },
      };
      return reply(w.status, w.body);
    }
    return reply(404);
  }) as typeof fetch;
  return { impl, calls };
}

const stateOf = (report: Awaited<ReturnType<typeof runSetupCheck>>, id: string) => report.checks.find((c) => c.id === id)?.state;

describe("key format helpers", () => {
  it("reads the role of legacy JWT keys and the new sb_ keys", () => {
    expect(supabaseKeyKind(ANON)).toBe("anon");
    expect(supabaseKeyKind(SERVICE)).toBe("service");
    expect(supabaseKeyKind("sb_publishable_x")).toBe("anon");
    expect(supabaseKeyKind("sb_secret_x")).toBe("service");
    expect(supabaseKeyKind("hello")).toBe("unknown");
    expect(supabaseKeyKind(undefined)).toBe("missing");
  });

  it("tells test, live and wrong PayMongo keys apart", () => {
    expect(paymongoKeyMode("sk_test_1")).toBe("test");
    expect(paymongoKeyMode("sk_live_1")).toBe("live");
    expect(paymongoKeyMode("pk_test_1")).toBe("wrong");
    expect(paymongoKeyMode("")).toBe("missing");
  });
});

describe("runSetupCheck", () => {
  it("passes a correctly wired test deployment", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(report.accountsReady).toBe(true);
    expect(report.paymentsReady).toBe(true);
    expect(report.paymentMode).toBe("test");
    expect(report.checks.filter((c) => c.state === "fix" || c.state === "missing")).toEqual([]);
  });

  it("never puts a key or secret in its answer", async () => {
    const { impl } = fakeFetch({ webhooks: { status: 200, body: { data: [{ attributes: { url: `${SITE}/api/paymongo-webhook`, status: "enabled", secret_key: "whsk_other", events: ["checkout_session.payment.paid"] } }] } } });
    const text = JSON.stringify(await runSetupCheck(GOOD_ENV, SITE, impl, []));
    for (const secret of [ANON, SERVICE, "sk_test_abc123", "whsk_good", "whsk_other"]) expect(text).not.toContain(secret);
  });

  it("makes no network calls and reports every missing setting on an empty deployment", async () => {
    const { impl, calls } = fakeFetch();
    const report = await runSetupCheck({}, SITE, impl, []);
    expect(calls).toEqual([]);
    expect(report.accountsReady).toBe(false);
    expect(report.paymentsReady).toBe(false);
    expect(stateOf(report, "supabase-vars")).toBe("missing");
    expect(stateOf(report, "paymongo-key")).toBe("missing");
    expect(stateOf(report, "webhook-secret")).toBe("missing");
  });

  it("tells the owner the right place to add settings: Netlify by default, Cloudflare on the worker", async () => {
    const detail = (report: Awaited<ReturnType<typeof runSetupCheck>>, id: string) => report.checks.find((c) => c.id === id)?.detail ?? "";
    const netlify = await runSetupCheck({}, SITE, fakeFetch().impl, []);
    expect(detail(netlify, "paymongo-key")).toContain("Netlify");
    expect(detail(netlify, "supabase-vars")).toContain("Clear cache and deploy site");
    const cloudflare = await runSetupCheck({ HOSTING: "cloudflare" }, "https://app.interviewmate-ai.workers.dev", fakeFetch().impl, []);
    for (const id of ["paymongo-key", "webhook-secret", "supabase-vars"]) {
      expect(detail(cloudflare, id)).toContain("Cloudflare");
      expect(detail(cloudflare, id)).not.toContain("Netlify");
    }
  });

  it("flags a secret placed in a public VITE_ variable", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck({ ...GOOD_ENV, VITE_SUPABASE_SERVICE_ROLE_KEY: SERVICE }, SITE, impl, []);
    expect(stateOf(report, "no-public-secrets")).toBe("fix");
    expect(report.paymentsReady).toBe(false);
  });

  it("catches the anon key pasted as the service key", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck({ ...GOOD_ENV, SUPABASE_SERVICE_ROLE_KEY: ANON }, SITE, impl, []);
    expect(stateOf(report, "service-kind")).toBe("fix");
    expect(report.accountsReady).toBe(false);
  });

  it("asks for the SQL when the membership tables are missing", async () => {
    const { impl } = fakeFetch({ subscriptions: 404, attempts: 404 });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(stateOf(report, "database")).toBe("fix");
    expect(report.checks.find((c) => c.id === "database")?.detail).toContain("supabase/schema.sql");
  });

  it("asks to run the schema again when only the first SQL file ran", async () => {
    const { impl } = fakeFetch({ attempts: 404 });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(report.checks.find((c) => c.id === "database")?.title).toBe("The database is from an older version");
    expect(report.accountsReady).toBe(false);
  });

  it("asks to run the schema again when the practice-history table is missing", async () => {
    const { impl } = fakeFetch({ history: 404 });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(stateOf(report, "database")).toBe("fix");
    expect(report.checks.find((c) => c.id === "database")?.detail).toContain("supabase/schema.sql");
  });

  it("reports sign-up switched off in Supabase", async () => {
    const { impl } = fakeFetch({ settings: { status: 200, body: { disable_signup: true, external: { email: true } } } });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(stateOf(report, "signup-open")).toBe("fix");
  });

  it("finds a webhook that points to another Netlify address", async () => {
    const { impl } = fakeFetch({ webhooks: { status: 200, body: { data: [{ attributes: { url: "https://old-site.netlify.app/api/paymongo-webhook", status: "enabled", secret_key: "whsk_good", events: ["checkout_session.payment.paid"] } }] } } });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(stateOf(report, "webhook")).toBe("fix");
    expect(report.checks.find((c) => c.id === "webhook")?.detail).toContain("old-site.netlify.app");
    expect(report.paymentsReady).toBe(false);
  });

  it("finds a webhook secret that belongs to another webhook", async () => {
    const { impl } = fakeFetch({ webhooks: { status: 200, body: { data: [{ attributes: { url: `${SITE}/api/paymongo-webhook`, status: "enabled", secret_key: "whsk_other", events: ["checkout_session.payment.paid"] } }] } } });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(report.checks.find((c) => c.id === "webhook")?.title).toBe("PAYMONGO_WEBHOOK_SECRET belongs to a different webhook");
  });

  it("requires the checkout paid event and warns about the optional ones", async () => {
    const missingPaid = fakeFetch({ webhooks: { status: 200, body: { data: [{ attributes: { url: `${SITE}/api/paymongo-webhook`, status: "enabled", secret_key: "whsk_good", events: ["payment.paid"] } }] } } });
    expect(stateOf(await runSetupCheck(GOOD_ENV, SITE, missingPaid.impl, []), "webhook")).toBe("fix");
    const onlyPaid = fakeFetch({ webhooks: { status: 200, body: { data: [{ attributes: { url: `${SITE}/api/paymongo-webhook`, status: "enabled", secret_key: "whsk_good", events: ["checkout_session.payment.paid"] } }] } } });
    const report = await runSetupCheck(GOOD_ENV, SITE, onlyPaid.impl, []);
    expect(stateOf(report, "webhook")).toBe("warn");
    expect(report.paymentsReady).toBe(true);
  });

  it("warns, not passes silently, on a live key", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck({ ...GOOD_ENV, PAYMONGO_SECRET_KEY: "sk_live_abc" }, SITE, impl, []);
    expect(stateOf(report, "paymongo-key")).toBe("warn");
    expect(report.paymentMode).toBe("live");
  });

  it("treats an unreachable Supabase as not ready", async () => {
    const impl = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    const report = await runSetupCheck(GOOD_ENV, SITE, impl, []);
    expect(stateOf(report, "signup-open")).toBe("fix");
    expect(report.accountsReady).toBe(false);
    expect(report.paymentsReady).toBe(false);
  });
});

describe("runSetupCheck with QR payments", () => {
  const { PAYMONGO_SECRET_KEY: _k, PAYMONGO_WEBHOOK_SECRET: _w, ...QR_ENV } = GOOD_ENV;

  it("is ready with a QR method, the tables and an admin, and calls PayMongo optional", async () => {
    const { impl, calls } = fakeFetch();
    const report = await runSetupCheck(QR_ENV, SITE, impl, ["gcash"]);
    expect(report.paymentsReady).toBe(true);
    expect(report.paymentMode).toBe("qr");
    expect(stateOf(report, "qr-methods")).toBe("ok");
    expect(stateOf(report, "qr-admin")).toBe("ok");
    expect(stateOf(report, "paymongo-key")).toBe("info");
    expect(report.checks.some((c) => c.id === "webhook-secret")).toBe(false);
    expect(calls.some((url) => url.includes("paymongo.com"))).toBe(false);
    expect(report.checks.filter((c) => c.state === "fix" || c.state === "missing")).toEqual([]);
  });

  it("is not ready until an admin exists", async () => {
    const { impl } = fakeFetch({ admins: [] });
    const report = await runSetupCheck(QR_ENV, SITE, impl, ["gcash", "maya"]);
    expect(report.paymentsReady).toBe(false);
    expect(stateOf(report, "qr-admin")).toBe("missing");
    expect(report.checks.find((c) => c.id === "qr-methods")?.title).toContain("GCash, Maya");
  });

  it("asks for the database upgrade when the QR tables are missing", async () => {
    const { impl } = fakeFetch({ qrTable: 404 });
    const report = await runSetupCheck(QR_ENV, SITE, impl, ["bank"]);
    expect(report.paymentsReady).toBe(false);
    expect(stateOf(report, "qr-database")).toBe("fix");
  });

  it("without QR images, PayMongo settings are still asked for", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck(QR_ENV, SITE, impl, []);
    expect(stateOf(report, "qr-methods")).toBe("info");
    expect(stateOf(report, "paymongo-key")).toBe("missing");
    expect(report.paymentsReady).toBe(false);
  });
});
