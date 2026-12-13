// GET /api/billing-plans: the public price list and whether GCash payments are open. Every screen
// that shows a price reads it from here, so the site shows the price the server will record.
// Payments are by the owner's GCash QR only (PayMongo was removed in v3.14): there is no checkout
// provider to switch to, whatever keys are set.

import type { Config } from "@netlify/functions";
import { json, throttle } from "../lib/guard";
import { planPricePhp } from "../lib/plans";
import { gcashPaymentsStatus } from "../lib/payments";
import { supabaseAdminConfig } from "../lib/supabase-admin";
import { supportEmail } from "../lib/support";

export default async (req: Request, context?: { ip?: string }) => {
  if (req.method !== "GET") return json({ error: "Method not allowed." }, 405);
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`plans:${ip}`, 60, 60 * 1000)) return json({ error: "Too many requests." }, 429);
  const gcash = await gcashPaymentsStatus(supabaseAdminConfig());
  return json({
    currency: "PHP",
    plans: {
      "pro-monthly": { amountPhp: planPricePhp("pro-monthly"), days: 30 },
      "pro-annual": { amountPhp: planPricePhp("pro-annual"), days: 365 },
    },
    // One-time GCash payments. Nothing renews or charges automatically; members renew by paying again.
    renewal: "manual",
    payment: { method: "gcash", ready: gcash.open },
    support: { email: supportEmail() },
  });
};

export const config: Config = {
  path: "/api/billing-plans",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
