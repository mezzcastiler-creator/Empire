import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { PLANS, configuredPaymentMethods, isPlanId, planPricePhp } from "../lib/plans";
import { serviceHeaders, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);

  const ip = req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`checkout:${ip}`, 8, 10 * 60 * 1000)) return json({ error: "Too many checkout attempts. Please wait a few minutes." }, 429);

  const admin = supabaseAdminConfig();
  const paymongoKey = process.env.PAYMONGO_SECRET_KEY;
  if (!admin) {
    return json({ error: "Secure account and billing services are not configured yet. The site owner must complete the Supabase setup." }, 503);
  }
  if (!paymongoKey || !process.env.PAYMONGO_WEBHOOK_SECRET) return json({ error: "Secure checkout is not configured yet. The site owner must add the PayMongo secret key and webhook signing secret in Netlify." }, 503);

  const user = await verifiedUser(req, admin);
  if (!user) return json({ error: "Please sign in again before starting checkout." }, 401);

  const body = await req.json().catch(() => null) as { planId?: unknown; requestId?: unknown } | null;
  if (!body || !isPlanId(body.planId)) return json({ error: "Choose a valid InterviewMate membership plan." }, 400);
  const requestId = typeof body.requestId === "string" ? body.requestId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) return json({ error: "A valid checkout request ID is required. Please try again." }, 400);
  const planId = body.planId;
  const plan = PLANS[planId];
  const amountPhp = planPricePhp(planId);
  const amountCentavos = amountPhp * 100;
  const origin = new URL(req.url).origin;
  const reference = `IM-${requestId.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const paymentMethods = configuredPaymentMethods();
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
            cancel_url: `${origin}/?payment=cancelled&reference=${encodeURIComponent(reference)}`,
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

  const data = await response.json().catch(() => ({})) as { data?: { id?: string; attributes?: { checkout_url?: string; payment_intent?: { id?: string } } }; errors?: Array<{ detail?: string }> };
  const checkoutUrl = data.data?.attributes?.checkout_url;
  if (!response.ok || typeof checkoutUrl !== "string" || !checkoutUrl.startsWith("https://checkout.paymongo.com/")) {
    // Provider details are kept server-side; never expose account configuration or raw provider responses.
    console.error("PayMongo checkout creation failed", response.status, data.errors?.[0]?.detail ?? "Unknown provider error");
    return json({ error: "The payment provider could not create checkout. Confirm that your PayMongo account is activated and the selected payment methods are enabled." }, 502);
  }

  // Record the attempt so the member can see it as pending, then paid or failed. This is a
  // history row only: it never grants access. If it cannot be saved, checkout still works and
  // the signed webhook creates the paid record itself.
  const attempt = await fetch(`${admin.url}/rest/v1/payment_attempts?on_conflict=request_id`, {
    method: "POST",
    headers: { ...serviceHeaders(admin), Prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({
      user_id: user.id,
      request_id: requestId,
      reference_number: reference,
      checkout_session_id: data.data?.id ?? null,
      payment_intent_id: data.data?.attributes?.payment_intent?.id ?? null,
      plan_id: planId,
      amount_php: amountPhp,
      currency: "PHP",
      status: "pending",
    }),
  }).catch(() => null);
  if (!attempt?.ok) console.warn("Could not record the pending payment attempt", attempt?.status ?? "network");

  return json({ checkoutUrl, reference, amountPhp, currency: "PHP", periodDays: plan.periodDays, renewal: "manual" });
};

export const config: Config = {
  path: "/api/create-checkout",
  rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
