import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";

const PLANS = {
  "pro-monthly": { name: "InterviewMate Pro — 30-day access", defaultPhp: 399, periodDays: 30 },
  "pro-annual": { name: "InterviewMate Pro — 365-day access", defaultPhp: 3990, periodDays: 365 },
} as const;

type PlanId = keyof typeof PLANS;

function amountFor(planId: PlanId): number {
  const envKey = planId === "pro-monthly" ? "BILLING_PRO_MONTHLY_PHP" : "BILLING_PRO_ANNUAL_PHP";
  const configured = Number(process.env[envKey] ?? PLANS[planId].defaultPhp);
  return Number.isSafeInteger(configured) && configured >= 1 && configured <= 100000 ? configured : PLANS[planId].defaultPhp;
}

async function authenticatedUser(req: Request): Promise<{ id: string; email?: string } | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!token || !supabaseUrl || !anonKey) return null;
  const response = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: `Bearer ${token}` } });
  if (!response.ok) return null;
  const user = await response.json() as { id?: string; email?: string };
  return user.id ? { id: user.id, email: user.email } : null;
}

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);

  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`checkout:${ip}`, 8, 10 * 60 * 1000)) return json({ error: "Too many checkout attempts. Please wait a few minutes." }, 429);

  const supabaseUrl = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const paymongoKey = process.env.PAYMONGO_SECRET_KEY;
  if (!supabaseUrl || !anonKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return json({ error: "Secure account and billing services are not configured yet. The site owner must complete the Supabase setup." }, 503);
  }
  if (!paymongoKey || !process.env.PAYMONGO_WEBHOOK_SECRET) return json({ error: "Secure checkout is not configured yet. The site owner must add the PayMongo secret key and webhook signing secret in Netlify." }, 503);
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_TIER !== "paid") return json({ error: "Pro AI services are not configured yet. The site owner must activate the paid Gemini tier before accepting Pro payments." }, 503);

  const user = await authenticatedUser(req);
  if (!user) return json({ error: "Please sign in again before starting checkout." }, 401);

  const body = await req.json().catch(() => null) as { planId?: unknown; requestId?: unknown } | null;
  if (!body || typeof body.planId !== "string" || !Object.hasOwn(PLANS, body.planId)) return json({ error: "Choose a valid InterviewMate membership plan." }, 400);
  const requestId = typeof body.requestId === "string" ? body.requestId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) return json({ error: "A valid checkout request ID is required. Please try again." }, 400);
  const planId = body.planId as PlanId;
  const plan = PLANS[planId];
  const amountPhp = amountFor(planId);
  const amountCentavos = amountPhp * 100;
  const origin = new URL(req.url).origin;
  const reference = `IM-${requestId.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const allowed = new Set(["card", "gcash", "paymaya", "grab_pay", "shopeepay", "qrph", "dob", "brankas", "billease"]);
  const paymentMethods = (process.env.PAYMONGO_PAYMENT_METHOD_TYPES || "qrph").split(",").map((value) => value.trim().toLowerCase()).filter((value) => allowed.has(value));
  if (!paymentMethods.length) return json({ error: "No valid PayMongo payment methods are configured." }, 503);

  let response: Response;
  try {
    response = await fetch("https://api.paymongo.com/v2/checkout_sessions", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${paymongoKey}:`).toString("base64")}`,
        "Content-Type": "application/json",
        "Idempotency-Key": requestId,
      },
      body: JSON.stringify({
        data: {
          attributes: {
            line_items: [{ name: plan.name, amount: amountCentavos, currency: "PHP", quantity: 1 }],
            payment_method_types: paymentMethods,
            success_url: `${origin}/?payment=success&reference=${encodeURIComponent(reference)}`,
            cancel_url: `${origin}/?payment=cancelled`,
            reference_number: reference,
            send_email_receipt: true,
            metadata: {
              user_id: user.id,
              plan_id: planId,
              expected_amount: String(amountCentavos),
              period_days: String(plan.periodDays),
              reference_number: reference,
              request_id: requestId,
            },
          },
        },
      }),
    });
  } catch {
    return json({ error: "We could not reach the payment provider. Please try again." }, 502);
  }

  const data = await response.json().catch(() => ({})) as { data?: { attributes?: { checkout_url?: string } }; errors?: Array<{ detail?: string }> };
  const checkoutUrl = data.data?.attributes?.checkout_url;
  if (!response.ok || typeof checkoutUrl !== "string" || !checkoutUrl.startsWith("https://checkout.paymongo.com/")) {
    // Provider details are kept server-side; never expose account configuration or raw provider responses.
    console.error("PayMongo checkout creation failed", response.status, data.errors?.[0]?.detail ?? "Unknown provider error");
    return json({ error: "The payment provider could not create checkout. Confirm that your PayMongo account is activated and the selected payment methods are enabled." }, 502);
  }
  return json({ checkoutUrl, reference, amountPhp, currency: "PHP", periodDays: plan.periodDays });
};

export const config: Config = {
  path: "/api/create-checkout",
  rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
