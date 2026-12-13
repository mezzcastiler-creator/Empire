// Owner self-check for a deployment (Netlify or Cloudflare): are sign-up and GCash payments wired
// correctly? It reports only states and plain hints. It never returns a key, a secret or part of one.

import { redeployHint, settingsPlace } from "./hosting";
import { supportEmail } from "./support";
import { GCASH, type GcashQr } from "../../shared/manual-pay";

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
  /** "gcash" once members can pay the owner's GCash QR; PayMongo was removed in v3.14. */
  paymentMode: "gcash" | "none";
  checks: SetupCheck[];
}

/** Settings from the removed PayMongo checkout. They are never read; the check asks the owner to delete them. */
export const PAYMONGO_LEFTOVERS = ["PAYMONGO_SECRET_KEY", "PAYMONGO_WEBHOOK_SECRET", "PAYMONGO_PAYMENT_METHOD_TYPES"];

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
  qr: GcashQr = GCASH,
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

  // ---- Payments: the owner's GCash QR only, each payment approved by the owner ----
  const qrSet = Boolean(qr.image.trim() && qr.accountName.trim());
  if (qrSet) {
    add("payments", "gcash-qr", "ok", "Your GCash QR is set",
      `Members scan ${qr.image} and check that GCash shows ${qr.accountName} before they pay. They send the 13-digit Ref. No.; you find it in your GCash app and approve it at /admin. Pro turns on only after you approve.`);
  } else {
    add("payments", "gcash-qr", "missing", "Your GCash QR is not set", "Put your GCash QR image in public/pay/ and its path and recipient name in shared/manual-pay.ts (docs/QR-PAYMENTS.md).");
  }

  let adminOk = false;
  if (schemaOk) {
    const headers = { apikey: service!, Authorization: `Bearer ${service}` };
    const table = await probe(fetchImpl, `${serverUrl}/rest/v1/manual_payments?select=id&limit=1`, { method: "HEAD", headers });
    const ledger = await probe(fetchImpl, `${serverUrl}/rest/v1/membership_grants?select=id&limit=1`, { method: "HEAD", headers });
    const admins = await probe(fetchImpl, `${serverUrl}/rest/v1/site_admins?select=user_id&limit=1`, { headers });
    if (table.status !== 200 || ledger.status !== 200 || admins.status !== 200) {
      add("payments", "qr-database", "fix", "The GCash payment tables are missing or from an older version", "In Supabase, SQL Editor, run supabase/schema.sql again. It is safe to run more than once and keeps existing members, memberships and payments.");
    } else if (!Array.isArray(admins.body) || admins.body.length === 0) {
      add("payments", "qr-admin", "missing", "No admin account yet", "Sign up on the site with your own email, then add that account to the site_admins table (docs/QR-PAYMENTS.md shows how). Only admins can approve payments.");
    } else {
      adminOk = true;
      add("payments", "qr-admin", "ok", "An admin can approve payments", "Open /admin while signed in to review payments.");
    }
  }

  const support = supportEmail(env);
  if (support) {
    add("payments", "support-email", "ok", "Members can email you", `${support} is shown on the pay panel and on the Privacy, Terms and Refunds pages.`);
  } else {
    add("payments", "support-email", "missing", "No support email yet",
      `Add VITE_SUPPORT_EMAIL (a real inbox you check) in ${place}, ${redeployHint(env)}. GCash payments stay closed until it is set, so every paying member can ask for help or a refund.`);
  }

  const leftovers = PAYMONGO_LEFTOVERS.filter((name) => env[name]?.trim());
  if (leftovers.length) {
    add("payments", "paymongo-leftover", "warn", "Old PayMongo settings are still saved",
      `PayMongo was removed in v3.14 and these are never used: ${leftovers.join(", ")}. Delete them in ${place}. If you no longer use that PayMongo account, also roll the key in PayMongo.`);
  }
  const qrReady = qrSet && adminOk && Boolean(support);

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
  const paymentsReady = accountsReady && qrReady && noFixes;
  return { accountsReady, paymentsReady, paymentMode: paymentsReady ? "gcash" : "none", checks };
}
