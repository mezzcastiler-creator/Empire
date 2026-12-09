import type { Config } from "@netlify/functions";
import { createHmac, timingSafeEqual } from "node:crypto";
import { json } from "../lib/guard";

function configuredPrice(name: string, fallback: number): number {
  const value = Number(process.env[name] ?? fallback);
  return Number.isSafeInteger(value) && value >= 1 && value <= 100000 ? value : fallback;
}

const PLAN_PERIODS: Record<string, { amountPhp: number; days: number }> = {
  "pro-monthly": { amountPhp: configuredPrice("BILLING_PRO_MONTHLY_PHP", 399), days: 30 },
  "pro-annual": { amountPhp: configuredPrice("BILLING_PRO_ANNUAL_PHP", 3990), days: 365 },
};

function verifySignature(rawBody: string, header: string, secret: string, liveMode: boolean): boolean {
  const fields = Object.fromEntries(header.split(",").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? [part.trim(), ""] : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  }));
  const timestamp = fields.t;
  const supplied = liveMode ? fields.li : fields.te;
  if (!timestamp || !supplied || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 5 * 60) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  const expectedBytes = Buffer.from(expected, "hex");
  const suppliedBytes = Buffer.from(supplied, "hex");
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export default async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const webhookSecret = process.env.PAYMONGO_WEBHOOK_SECRET;
  const paymongoKey = process.env.PAYMONGO_SECRET_KEY;
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!webhookSecret || !paymongoKey || !supabaseUrl || !serviceKey) return json({ error: "Webhook service is not configured." }, 503);

  const rawBody = await req.text();
  if (rawBody.length > 250_000) return json({ error: "Payload is too large." }, 413);
  const keyIsLive = paymongoKey.startsWith("sk_live_");
  const signature = req.headers.get("paymongo-signature") ?? req.headers.get("Paymongo-Signature");
  // Verify the exact raw bytes before parsing or trusting any event fields.
  if (!signature || !verifySignature(rawBody, signature, webhookSecret, keyIsLive)) return json({ error: "Invalid webhook signature." }, 401);
  let payload: Record<string, any>;
  try { payload = JSON.parse(rawBody) as Record<string, any>; } catch { return json({ error: "Invalid JSON." }, 400); }

  const envelope = payload.data?.attributes ?? payload.data ?? payload;
  const liveMode = Boolean(envelope.livemode ?? payload.livemode);
  if (keyIsLive !== liveMode) return json({ error: "Payment mode mismatch." }, 400);

  const eventId = typeof payload.data?.id === "string" ? payload.data.id : typeof payload.id === "string" ? payload.id : "";
  const eventType = typeof envelope.type === "string" ? envelope.type : typeof payload.type === "string" ? payload.type : "";
  if (!eventId) return json({ error: "Missing event ID." }, 400);

  if (eventType === "payment.refund.updated") {
    const refund = envelope.data ?? payload.data?.data;
    const refundAttributes = refund?.attributes ?? {};
    if (refundAttributes.status !== "succeeded") return json({ received: true, ignored: true });
    const paymentId = typeof refundAttributes.payment_id === "string" ? refundAttributes.payment_id : "";
    const refundAmount = Number(refundAttributes.amount);
    if (!paymentId || !Number.isSafeInteger(refundAmount) || refundAmount <= 0) return json({ error: "Refund details are incomplete." }, 400);
    const refundResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/process_interviewmate_refund`, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_event_id: eventId, p_payment_id: paymentId, p_refund_amount: refundAmount }),
    });
    if (!refundResponse.ok) {
      console.error("InterviewMate refund update failed", refundResponse.status);
      return json({ error: "Refund was received but membership reconciliation needs a retry." }, 500);
    }
    return json({ received: true });
  }

  if (eventType !== "checkout_session.payment.paid") return json({ received: true, ignored: true });

  const checkoutSession = envelope.data ?? payload.data?.data;
  const attributes = checkoutSession?.attributes ?? {};
  const metadata = attributes.metadata ?? {};
  const userId = typeof metadata.user_id === "string" ? metadata.user_id : "";
  const planId = typeof metadata.plan_id === "string" ? metadata.plan_id : "";
  const plan = PLAN_PERIODS[planId];
  const paidPayment = Array.isArray(attributes.payments) ? attributes.payments.find((payment: any) => (payment.attributes?.status ?? payment.status) === "paid") : null;
  const paymentAttributes = paidPayment?.attributes ?? paidPayment ?? {};
  const amount = Number(paymentAttributes.amount ?? attributes.payment_intent?.attributes?.amount);
  const currency = String(paymentAttributes.currency ?? attributes.payment_intent?.attributes?.currency ?? "PHP");
  const paymentId = typeof paidPayment?.id === "string" ? paidPayment.id : typeof paymentAttributes.id === "string" ? paymentAttributes.id : "";
  const checkoutSessionId = typeof checkoutSession?.id === "string" ? checkoutSession.id : "";

  if (!isUuid(userId) || !plan || !checkoutSessionId || !paymentId) return json({ error: "Payment metadata is incomplete." }, 400);
  if (currency !== "PHP" || amount !== plan.amountPhp * 100 || Number(metadata.expected_amount) !== amount) {
    console.warn("InterviewMate payment amount or currency did not match the expected plan.");
    return json({ error: "Payment amount did not match the membership plan." }, 400);
  }

  const rpcResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/process_interviewmate_payment`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      p_event_id: eventId,
      p_user_id: userId,
      p_plan_id: planId,
      p_checkout_session_id: checkoutSessionId,
      p_payment_id: paymentId,
      p_amount: amount,
      p_period_days: plan.days,
    }),
  });
  if (!rpcResponse.ok) {
    console.error("InterviewMate payment activation failed", rpcResponse.status);
    return json({ error: "Payment was received but membership activation needs a retry." }, 500);
  }
  return json({ received: true });
};

export const config: Config = { path: "/api/paymongo-webhook" };
