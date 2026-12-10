import type { Config } from "@netlify/functions";
import { json, throttle } from "../lib/guard";
import { configuredPaymentMethods, planPricePhp } from "../lib/plans";
import { enabledQrMethods } from "../../shared/manual-pay";
import { siteHasAdmin, supabaseAdminConfig } from "../lib/supabase-admin";

export default async (req: Request) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`plans:${ip}`, 60, 60 * 1000)) return json({ error: "Too many requests." }, 429);
  const accounts = Boolean(
    process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY &&
    process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const payments = Boolean(process.env.PAYMONGO_SECRET_KEY && process.env.PAYMONGO_WEBHOOK_SECRET);
  const privateAI = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_TIER === "paid");
  const missing = [
    ...(!accounts ? ["Supabase browser and server credentials"] : []),
    ...(!payments ? ["PayMongo secret key and webhook signing secret"] : []),
  ];
  // Pro Academy and the local live-interview coach can work without a paid LLM.
  // Paid Gemini is an optional privacy-preserving enhancement for generative answers on real profiles.
  const checkoutReady = accounts && payments;
  // Pay by QR: the owner's own QR codes, approved by hand at /admin. Used when PayMongo is not set up.
  // It opens only once an admin exists, so nobody pays when no one can approve the payment.
  const qrMethods = enabledQrMethods().map((method) => method.id);
  const adminConfig = supabaseAdminConfig();
  const qrReady = accounts && qrMethods.length > 0 && adminConfig !== null && await siteHasAdmin(adminConfig);
  return json({
    currency: "PHP",
    checkoutReady,
    qr: { ready: qrReady, methods: qrReady ? qrMethods : [] },
    setup: { accounts, payments, privateAI, missing },
    plans: {
      "pro-monthly": { amountPhp: planPricePhp("pro-monthly"), days: 30 },
      "pro-annual": { amountPhp: planPricePhp("pro-annual"), days: 365 },
    },
    // Hosted Checkout with QR Ph and e-wallets is a one-time payment. Members renew by paying again.
    renewal: "manual",
    paymentMethods: configuredPaymentMethods(),
  });
};

export const config: Config = {
  path: "/api/billing-plans",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
