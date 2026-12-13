// The owner self-check, run against stand-in Supabase responses. Payments are GCash QR only.
import { describe, expect, it } from "vitest";
import { runSetupCheck, supabaseKeyKind } from "../netlify/lib/setup-check";
import { GCASH } from "../shared/manual-pay";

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
  VITE_SUPPORT_EMAIL: "help@example.test",
};
const NO_QR = { ...GCASH, image: "" };

interface Fake {
  settings?: { status: number; body?: unknown };
  subscriptions?: number;
  attempts?: number;
  history?: number;
  qrTable?: number;
  ledger?: number;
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
    if (url.includes("/rest/v1/membership_grants")) return new Response(null, { status: fake.ledger ?? 200 });
    if (url.includes("/rest/v1/site_admins")) return reply(200, fake.admins ?? [{ user_id: "owner" }]);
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
});

describe("runSetupCheck", () => {
  it("passes a correctly wired deployment: GCash QR, tables, an admin and a support email", async () => {
    const { impl, calls } = fakeFetch();
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(report.accountsReady).toBe(true);
    expect(report.paymentsReady).toBe(true);
    expect(report.paymentMode).toBe("gcash");
    expect(stateOf(report, "gcash-qr")).toBe("ok");
    expect(stateOf(report, "qr-admin")).toBe("ok");
    expect(stateOf(report, "support-email")).toBe("ok");
    expect(report.checks.filter((c) => c.state === "fix" || c.state === "missing")).toEqual([]);
    expect(calls.some((url) => url.includes("paymongo"))).toBe(false);
  });

  it("never puts a key or secret in its answer", async () => {
    const { impl } = fakeFetch();
    const text = JSON.stringify(await runSetupCheck({ ...GOOD_ENV, PAYMONGO_SECRET_KEY: "sk_test_abc123", PAYMONGO_WEBHOOK_SECRET: "whsk_good" }, SITE, impl));
    for (const secret of [ANON, SERVICE, "sk_test_abc123", "whsk_good"]) expect(text).not.toContain(secret);
  });

  it("makes no network calls and reports every missing setting on an empty deployment", async () => {
    const { impl, calls } = fakeFetch();
    const report = await runSetupCheck({}, SITE, impl);
    expect(calls).toEqual([]);
    expect(report.accountsReady).toBe(false);
    expect(report.paymentsReady).toBe(false);
    expect(report.paymentMode).toBe("none");
    expect(stateOf(report, "supabase-vars")).toBe("missing");
    expect(stateOf(report, "support-email")).toBe("missing");
    expect(report.checks.some((c) => /paymongo|webhook/i.test(c.id))).toBe(false);
  });

  it("tells the owner the right place to add settings: Netlify by default, Cloudflare on the worker", async () => {
    const detail = (report: Awaited<ReturnType<typeof runSetupCheck>>, id: string) => report.checks.find((c) => c.id === id)?.detail ?? "";
    const netlify = await runSetupCheck({}, SITE, fakeFetch().impl);
    expect(detail(netlify, "support-email")).toContain("Netlify");
    expect(detail(netlify, "supabase-vars")).toContain("Clear cache and deploy site");
    const cloudflare = await runSetupCheck({ HOSTING: "cloudflare" }, "https://app.interviewmate-ai.workers.dev", fakeFetch().impl);
    for (const id of ["support-email", "supabase-vars"]) {
      expect(detail(cloudflare, id)).toContain("Cloudflare");
      expect(detail(cloudflare, id)).not.toContain("Netlify");
    }
  });

  it("flags a secret placed in a public VITE_ variable", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck({ ...GOOD_ENV, VITE_SUPABASE_SERVICE_ROLE_KEY: SERVICE }, SITE, impl);
    expect(stateOf(report, "no-public-secrets")).toBe("fix");
    expect(report.paymentsReady).toBe(false);
  });

  it("catches the anon key pasted as the service key", async () => {
    const { impl } = fakeFetch();
    const report = await runSetupCheck({ ...GOOD_ENV, SUPABASE_SERVICE_ROLE_KEY: ANON }, SITE, impl);
    expect(stateOf(report, "service-kind")).toBe("fix");
    expect(report.accountsReady).toBe(false);
  });

  it("asks for the SQL when the membership tables are missing", async () => {
    const { impl } = fakeFetch({ subscriptions: 404, attempts: 404 });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(stateOf(report, "database")).toBe("fix");
    expect(report.checks.find((c) => c.id === "database")?.detail).toContain("supabase/schema.sql");
  });

  it("asks to run the schema again when only the first SQL file ran", async () => {
    const { impl } = fakeFetch({ attempts: 404 });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(report.checks.find((c) => c.id === "database")?.title).toBe("The database is from an older version");
    expect(report.accountsReady).toBe(false);
  });

  it("asks to run the schema again when the practice-history table is missing", async () => {
    const { impl } = fakeFetch({ history: 404 });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(stateOf(report, "database")).toBe("fix");
    expect(report.checks.find((c) => c.id === "database")?.detail).toContain("supabase/schema.sql");
  });

  it("reports sign-up switched off in Supabase", async () => {
    const { impl } = fakeFetch({ settings: { status: 200, body: { disable_signup: true, external: { email: true } } } });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(stateOf(report, "signup-open")).toBe("fix");
  });

  it("treats an unreachable Supabase as not ready", async () => {
    const impl = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(stateOf(report, "signup-open")).toBe("fix");
    expect(report.accountsReady).toBe(false);
    expect(report.paymentsReady).toBe(false);
  });
});

describe("runSetupCheck: GCash payments open only when someone can handle them", () => {
  it("is not ready until an admin exists", async () => {
    const { impl } = fakeFetch({ admins: [] });
    const report = await runSetupCheck(GOOD_ENV, SITE, impl);
    expect(report.paymentsReady).toBe(false);
    expect(stateOf(report, "qr-admin")).toBe("missing");
  });

  it("is not ready without a support email, or with one that isn't an email", async () => {
    const { VITE_SUPPORT_EMAIL: _e, ...noEmail } = GOOD_ENV;
    expect((await runSetupCheck(noEmail, SITE, fakeFetch().impl)).paymentsReady).toBe(false);
    const bad = await runSetupCheck({ ...GOOD_ENV, VITE_SUPPORT_EMAIL: "call us" }, SITE, fakeFetch().impl);
    expect(stateOf(bad, "support-email")).toBe("missing");
    expect(bad.paymentsReady).toBe(false);
  });

  it("asks for the database upgrade when the payment or ledger tables are missing", async () => {
    expect(stateOf(await runSetupCheck(GOOD_ENV, SITE, fakeFetch({ qrTable: 404 }).impl), "qr-database")).toBe("fix");
    const oldLedger = await runSetupCheck(GOOD_ENV, SITE, fakeFetch({ ledger: 404 }).impl);
    expect(stateOf(oldLedger, "qr-database")).toBe("fix");
    expect(oldLedger.paymentsReady).toBe(false);
  });

  it("is not ready without the GCash QR", async () => {
    const report = await runSetupCheck(GOOD_ENV, SITE, fakeFetch().impl, NO_QR);
    expect(stateOf(report, "gcash-qr")).toBe("missing");
    expect(report.paymentsReady).toBe(false);
  });

  it("warns about leftover PayMongo settings but never uses them", async () => {
    const { impl, calls } = fakeFetch();
    const report = await runSetupCheck({ ...GOOD_ENV, PAYMONGO_SECRET_KEY: "sk_live_abc", PAYMONGO_WEBHOOK_SECRET: "whsk_x" }, SITE, impl);
    expect(stateOf(report, "paymongo-leftover")).toBe("warn");
    expect(report.checks.find((c) => c.id === "paymongo-leftover")?.detail).toContain("PAYMONGO_SECRET_KEY, PAYMONGO_WEBHOOK_SECRET");
    expect(report.paymentMode).toBe("gcash");
    expect(report.paymentsReady).toBe(true);
    expect(calls.some((url) => url.includes("paymongo"))).toBe(false);
  });

  it("does not warn when no PayMongo settings are left", async () => {
    const report = await runSetupCheck(GOOD_ENV, SITE, fakeFetch().impl);
    expect(report.checks.some((c) => c.id === "paymongo-leftover")).toBe(false);
  });
});
