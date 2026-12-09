import type { Config } from "@netlify/functions";
import { json, throttle } from "../lib/guard";

function configuredPrice(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  return Number.isSafeInteger(value) && value >= 1 && value <= 100000 ? value : fallback;
}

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
  return json({
    currency: "PHP",
    checkoutReady,
    setup: { accounts, payments, privateAI, missing },
    plans: {
      "pro-monthly": { amountPhp: configuredPrice("BILLING_PRO_MONTHLY_PHP", 399), days: 30 },
      "pro-annual": { amountPhp: configuredPrice("BILLING_PRO_ANNUAL_PHP", 3990), days: 365 },
    },
  });
};

export const config: Config = {
  path: "/api/billing-plans",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
