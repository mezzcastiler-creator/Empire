// Owner self-check for a deployment (Netlify or Cloudflare): are sign-up and payments wired correctly?
// It reports only states and plain hints. It never returns a key, a secret or part of one.

import { redeployHint, settingsPlace } from "./hosting";
import { enabledQrMethods, QR_METHODS } from "../../shared/manual-pay";

type Env = Record<string, string | undefined>;

export type CheckState = "ok" | "missing" | "fix" | "warn" | "info";
export type CheckArea = "accounts" | "payments" | "safety" | "ai";

export interface SetupCheck {
  id: string;
  area: CheckArea;
  state: CheckState;
  title: string;
  detail: string;
}

export interface SetupReport {
  accountsReady: boolean;
  paymentsReady: boolean;
  paymentMode: "test" | "live" | "qr" | "none";
  checks: SetupCheck[];
}

const WEBHOOK_PATH = "/api/paymongo-webhook";
const REQUIRED_EVENT = "checkout_session.payment.paid";
const RECOMMENDED_EVENTS = ["payment.failed", "payment.refund.updated"];

/** What kind of Supabase key a value looks like, read from its format only (never verified, never echoed). */
export function supabaseKeyKind(value: string | undefined): "missing" | "anon" | "service" | "unknown" {
  if (!value) return "missing";
  if (value.startsWith("sb_publishable_")) return "anon";
  if (value.startsWith("sb_secret_")) return "service";
  const parts = value.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { role?: string };
      if (payload.role === "anon") return "anon";
      if (payload.role === "service_role") return "service";
    } catch {
      // not a readable JWT: fall through
    }
  }
  return "unknown";
}

export function paymongoKeyMode(value: string | undefined): "test" | "live" | "missing" | "wrong" {
  if (!value) return "missing";
  if (value.startsWith("sk_test_")) return "test";
  if (value.startsWith("sk_live_")) return "live";
  return "wrong";
}

const trimSlash = (value: string | undefined) => value?.trim().replace(/\/+$/, "") ?? "";

async function probe(fetchImpl: typeof fetch, url: string, init: RequestInit): Promise<{ status: number; body: unknown }> {
  try {
    const response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(6000) });
    const body = init.method === "HEAD" ? null : await response.json().catch(() => null);
    return { status: response.status, body };
  } catch {
    return { status: 0, body: null };
  }
}

export async function runSetupCheck(
  env: Env,
  siteOrigin: string,
  fetchImpl: typeof fetch = fetch,
  qrMethodIds: string[] = enabledQrMethods().map((method) => method.id),
): Promise<SetupReport> {
  const checks: SetupCheck[] = [];
  const place = settingsPlace(env);
  const add = (area: CheckArea, id: string, state: CheckState, title: string, detail: string) => checks.push({ id, area, state, title, detail });

  // Safety first: a secret in a VITE_ variable is copied into the public JavaScript at build time.
  const leaked = Object.keys(env).filter((name) => /^VITE_/.test(name) && /SERVICE|SECRET|PAYMONGO|GEMINI|WEBHOOK|PRIVATE/i.test(name));
  if (leaked.length) {
    add("safety", "no-public-secrets", "fix", "A secret is in a public VITE_ variable",
      `Delete ${leaked.join(", ")} in ${place} now and rotate that key. Anything that starts with VITE_ is copied into the public website code. Secret keys must never start with VITE_.`);
  } else {
    add("safety", "no-public-secrets", "ok", "No secret keys in public VITE_ variables", "Secret keys stay on the server.");
  }

  // ---- Accounts (Supabase) ----
  const browserUrl = trimSlash(env.VITE_SUPABASE_URL);
  const serverUrl = trimSlash(env.SUPABASE_URL);
  const browserAnon = env.VITE_SUPABASE_ANON_KEY?.trim();
  const serverAnon = env.SUPABASE_ANON_KEY?.trim();
  const service = env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  const missingAccountVars = [
    !browserUrl && "VITE_SUPABASE_URL", !browserAnon && "VITE_SUPABASE_ANON_KEY",
    !serverUrl && "SUPABASE_URL", !serverAnon && "SUPABASE_ANON_KEY", !service && "SUPABASE_SERVICE_ROLE_KEY",
  ].filter(Boolean) as string[];

  if (missingAccountVars.length) {
    add("accounts", "supabase-vars", "missing", "Supabase settings are missing",
      `Add ${missingAccountVars.join(", ")} in ${place}, ${redeployHint(env)}. The VITE_ values are read only when the site is built.`);
  } else {
    add("accounts", "supabase-vars", "ok", "All five Supabase settings are present", "URL, public key and server key are set.");
  }

  let urlOk = false;
  if (serverUrl) {
    let parsed: URL | null = null;
    try { parsed = new URL(serverUrl); } catch { parsed = null; }
    if (!parsed || parsed.protocol !== "https:" || parsed.pathname !== "/") {
      add("accounts", "supabase-url", "fix", "SUPABASE_URL does not look right",
        "Use only the Project URL from Supabase (Project Settings, API), for example https://abcd1234.supabase.co, with nothing after .co.");
    } else {
      urlOk = true;
      if (browserUrl && browserUrl !== serverUrl) {
        add("accounts", "supabase-match", "fix", "The two Supabase URLs are different",
          "VITE_SUPABASE_URL and SUPABASE_URL must be the same Project URL.");
      }
    }
  }
  if (browserAnon && serverAnon && browserAnon !== serverAnon) {
    add("accounts", "anon-match", "fix", "The two public (anon) keys are different", "VITE_SUPABASE_ANON_KEY and SUPABASE_ANON_KEY must be the same public key.");
  }

  const anonKind = supabaseKeyKind(serverAnon || browserAnon);
  const serviceKind = supabaseKeyKind(service);
  if (anonKind === "service") {
    add("accounts", "anon-kind", "fix", "The public key is actually the secret key",
      "Put the anon or publishable key in SUPABASE_ANON_KEY and VITE_SUPABASE_ANON_KEY. Then rotate the secret key in Supabase, because it was exposed in the public site code.");
  }
  if (service && (serviceKind === "anon" || service === serverAnon || service === browserAnon)) {
    add("accounts", "service-kind", "fix", "SUPABASE_SERVICE_ROLE_KEY is the public key",
      "Paste the service_role (or sb_secret_) key from Supabase, Project Settings, API. Payments cannot switch Pro on without it.");
  } else if (service && serviceKind === "unknown") {
    add("accounts", "service-kind", "warn", "Could not recognise the server key format", "Make sure you copied the whole service_role or sb_secret_ key with no spaces.");
  }

  let authReachable = false;
  if (urlOk && (serverAnon || browserAnon)) {
    const settings = await probe(fetchImpl, `${serverUrl}/auth/v1/settings`, { headers: { apikey: (serverAnon || browserAnon)! } });
    const body = settings.body as { disable_signup?: boolean; mailer_autoconfirm?: boolean; external?: { email?: boolean } } | null;
    if (settings.status === 200 && body) {
      authReachable = true;
      if (body.disable_signup) {
        add("accounts", "signup-open", "fix", "Sign-up is switched off in Supabase", "Turn on \"Allow new users to sign up\" in Supabase, Authentication, Sign In / Providers.");
      } else if (body.external && body.external.email === false) {
        add("accounts", "signup-open", "fix", "Email sign-in is switched off in Supabase", "Turn on the Email provider in Supabase, Authentication, Sign In / Providers.");
      } else {
        add("accounts", "signup-open", "ok", "Supabase is reachable and accepts email sign-up", "New members can register.");
      }
      add("accounts", "email-confirm", "info", body.mailer_autoconfirm ? "Email confirmation is off" : "Email confirmation is on",
        body.mailer_autoconfirm
          ? "New members can sign in straight away. Turn confirmation on before launch so fake emails can't register."
          : `New members must click the link in their email first. In Supabase, Authentication, URL Configuration, set the Site URL to ${siteOrigin} and add ${siteOrigin}/** to Redirect URLs.`);
    } else if (settings.status === 401 || settings.status === 403) {
      add("accounts", "signup-open", "fix", "Supabase rejected the public key", "Copy the anon or publishable key again from Supabase, Project Settings, API.");
    } else {
      add("accounts", "signup-open", "fix", "Could not reach Supabase", "Check that SUPABASE_URL is your Project URL and that the Supabase project is not paused.");
    }
  }

  let schemaOk = false;
  if (urlOk && service && serviceKind !== "anon") {
    const headers = { apikey: service, Authorization: `Bearer ${service}` };
    const base = await probe(fetchImpl, `${serverUrl}/rest/v1/subscriptions?select=user_id&limit=1`, { method: "HEAD", headers });
    const upgrade = await probe(fetchImpl, `${serverUrl}/rest/v1/payment_attempts?select=id&limit=1`, { method: "HEAD", headers });
    const history = await probe(fetchImpl, `${serverUrl}/rest/v1/interview_sessions?select=id&limit=1`, { method: "HEAD", headers });
    if (base.status === 401 || base.status === 403) {
      add("accounts", "database", "fix", "Supabase rejected the server key", "Copy the service_role or sb_secret_ key again from Supabase, Project Settings, API.");
    } else if (base.status !== 200) {
      add("accounts", "database", "fix", "The membership tables are not set up", "In Supabase, SQL Editor, paste and run the whole supabase/schema.sql file.");
    } else if (upgrade.status !== 200 || history.status !== 200) {
      add("accounts", "database", "fix", "The database is from an older version", "In Supabase, SQL Editor, run supabase/schema.sql again. It is safe to run more than once and keeps existing members.");
    } else {
      schemaOk = true;
      add("accounts", "database", "ok", "Membership tables are ready", "supabase/schema.sql has been run.");
    }
  }

  // ---- Payments by QR (owner approves each one) ----
  let qrReady = false;
  const qrLabels = QR_METHODS.filter((method) => qrMethodIds.includes(method.id)).map((method) => method.label);
  if (qrLabels.length) {
    add("payments", "qr-methods", "ok", `QR payments are on: ${qrLabels.join(", ")}`,
      "Members pay your QR and send the reference number. Check each one in your own app, then approve it at /admin. Pro turns on only after you approve.");
    if (schemaOk) {
      const headers = { apikey: service!, Authorization: `Bearer ${service}` };
      const table = await probe(fetchImpl, `${serverUrl}/rest/v1/manual_payments?select=id&limit=1`, { method: "HEAD", headers });
      const admins = await probe(fetchImpl, `${serverUrl}/rest/v1/site_admins?select=user_id&limit=1`, { headers });
      if (table.status !== 200 || admins.status !== 200) {
        add("payments", "qr-database", "fix", "The QR payment tables are not set up", "In Supabase, SQL Editor, run supabase/schema.sql again. It is safe to run more than once and keeps existing members.");
      } else if (!Array.isArray(admins.body) || admins.body.length === 0) {
        add("payments", "qr-admin", "missing", "No admin account yet", "Sign up on the site with your own email, then add that account to the site_admins table (docs/QR-PAYMENTS.md shows how). Only admins can approve payments.");
      } else {
        qrReady = true;
        add("payments", "qr-admin", "ok", "An admin can approve payments", "Open /admin while signed in to review payments.");
      }
    }
  } else {
    add("payments", "qr-methods", "info", "QR payments are off", "Add your GCash, Maya or bank QR image (docs/QR-PAYMENTS.md) to take payments without a payment provider.");
  }

  // ---- Payments (PayMongo) ----
  const mode = paymongoKeyMode(env.PAYMONGO_SECRET_KEY?.trim());
  const webhookSecret = env.PAYMONGO_WEBHOOK_SECRET?.trim();
  const paymongoOptional = qrLabels.length > 0 && mode === "missing" && !webhookSecret;
  if (paymongoOptional) {
    add("payments", "paymongo-key", "info", "PayMongo is off (optional)", "Not needed while you take QR payments. Add PAYMONGO_SECRET_KEY and PAYMONGO_WEBHOOK_SECRET only if you want automatic checkout later.");
  } else if (mode === "missing") {
    add("payments", "paymongo-key", "missing", "PAYMONGO_SECRET_KEY is missing", `Add your PayMongo test secret key (it starts with sk_test_) as a secret in ${place}.`);
  } else if (mode === "wrong") {
    add("payments", "paymongo-key", "fix", "PAYMONGO_SECRET_KEY is not a secret key", "Use the key that starts with sk_test_ (for testing) or sk_live_. The pk_ key is the public one and will not work here.");
  } else if (mode === "live") {
    add("payments", "paymongo-key", "warn", "PayMongo is in LIVE mode", "Real money will be charged. Test first with the sk_test_ key and its own webhook, then switch.");
  } else {
    add("payments", "paymongo-key", "ok", "PayMongo test key is set", "Test payments will not charge real money.");
  }

  if (paymongoOptional) {
    // QR payments are in use; no PayMongo settings are expected.
  } else if (!webhookSecret) {
    add("payments", "webhook-secret", "missing", "PAYMONGO_WEBHOOK_SECRET is missing", `Create the webhook (see below) and paste its signing secret (starts with whsk_) as a secret in ${place}.`);
  } else if (!webhookSecret.startsWith("whsk_")) {
    add("payments", "webhook-secret", "fix", "PAYMONGO_WEBHOOK_SECRET does not look right", "It is the webhook's own secret and starts with whsk_. It is not the sk_ key.");
  }

  let webhookOk = false;
  if (mode === "test" || mode === "live") {
    const auth = `Basic ${Buffer.from(`${env.PAYMONGO_SECRET_KEY!.trim()}:`).toString("base64")}`;
    const list = await probe(fetchImpl, "https://api.paymongo.com/v1/webhooks", { headers: { Authorization: auth, accept: "application/json" } });
    if (list.status === 401) {
      add("payments", "webhook", "fix", "PayMongo rejected the secret key", "Copy the secret key again from the PayMongo dashboard, Developers, API keys.");
    } else if (list.status !== 200) {
      add("payments", "webhook", "warn", "Could not read your PayMongo webhooks right now", "Try the check again in a minute.");
    } else {
      type Hook = { attributes?: { url?: string; events?: string[]; status?: string; secret_key?: string } };
      const hooks = (((list.body as { data?: Hook[] } | null)?.data) ?? []).map((hook) => hook.attributes ?? {});
      const ours = hooks.filter((hook) => {
        try { return new URL(hook.url ?? "").pathname.replace(/\/+$/, "") === WEBHOOK_PATH; } catch { return false; }
      });
      const here = ours.find((hook) => { try { return new URL(hook.url!).origin === siteOrigin; } catch { return false; } });
      const expected = `${siteOrigin}${WEBHOOK_PATH}`;
      if (!ours.length) {
        add("payments", "webhook", "fix", "No PayMongo webhook points to this site",
          `In PayMongo, Developers, Webhooks, add ${expected} with the event ${REQUIRED_EVENT} (also ${RECOMMENDED_EVENTS.join(" and ")}).`);
      } else if (!here) {
        const hosts = [...new Set(ours.map((hook) => { try { return new URL(hook.url!).host; } catch { return "?"; } }))].join(", ");
        add("payments", "webhook", "fix", "The webhook points to a different site address",
          `It points to ${hosts}. Add one for ${expected}. Each site address needs its own webhook.`);
      } else if (here.status && here.status !== "enabled") {
        add("payments", "webhook", "fix", "The webhook is turned off", "Enable it in PayMongo, Developers, Webhooks.");
      } else if (!(here.events ?? []).includes(REQUIRED_EVENT)) {
        add("payments", "webhook", "fix", `The webhook does not send ${REQUIRED_EVENT}`, "Without this event Pro is never switched on after a payment. Edit the webhook and add it.");
      } else if (webhookSecret && here.secret_key && here.secret_key !== webhookSecret) {
        add("payments", "webhook", "fix", "PAYMONGO_WEBHOOK_SECRET belongs to a different webhook",
          `Copy the signing secret of the webhook for ${expected} into ${place}, then redeploy. Every payment is rejected until it matches.`);
      } else {
        webhookOk = Boolean(webhookSecret?.startsWith("whsk_"));
        const missingEvents = RECOMMENDED_EVENTS.filter((event) => !(here.events ?? []).includes(event));
        add("payments", "webhook", missingEvents.length ? "warn" : "ok", "The webhook for this site is ready",
          missingEvents.length ? `Payments will work. Also add ${missingEvents.join(" and ")} so failed payments and refunds show correctly.` : "Signed payment events will reach this site.");
      }
    }
  }

  // ---- Optional AI ----
  if (!env.GEMINI_API_KEY) {
    add("ai", "gemini", "info", "Paid AI is off (optional)", "The interview coach, Tagalog help and all lessons work without it.");
  } else if (env.GEMINI_TIER === "paid") {
    add("ai", "gemini", "ok", "Paid Gemini is on for Pro members", "Members' own profiles may use AI answers.");
  } else {
    add("ai", "gemini", "info", "Gemini free tier: AI coach and demo", "The AI interview coach (general practice questions, contact details removed, notice shown first) and the fixed demo use the free tier. Resumes and personal profiles are never sent to the free tier; they need GEMINI_TIER=paid on a billed Gemini project.");
  }

  const accountsReady = missingAccountVars.length === 0 && authReachable && schemaOk && !checks.some((c) => c.area === "accounts" && c.state === "fix");
  const noFixes = !checks.some((c) => (c.area === "payments" || c.area === "safety") && c.state === "fix");
  const paymongoReady = accountsReady && webhookOk && noFixes;
  const paymentsReady = paymongoReady || (accountsReady && qrReady && noFixes);
  const paymentMode = paymongoReady && (mode === "test" || mode === "live") ? mode : paymentsReady ? "qr" : "none";
  return { accountsReady, paymentsReady, paymentMode, checks };
}
