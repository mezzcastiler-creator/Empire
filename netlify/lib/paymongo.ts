// PayMongo webhook handling as plain functions, so every rule can be unit-tested
// without a network: signature, environment, amount, currency, plan and event type.

import { createHmac, timingSafeEqual } from "node:crypto";
import { PLANS, isPlanId, planPricePhp, type PlanId } from "./plans";

export const SIGNATURE_TOLERANCE_SECONDS = 5 * 60;

/** Verifies `Paymongo-Signature: t=<unix>,te=<test sig>,li=<live sig>` against the exact raw body. */
export function verifyPaymongoSignature(rawBody: string, header: string, secret: string, liveKey: boolean, nowSeconds = Date.now() / 1000): boolean {
  const fields = Object.fromEntries(header.split(",").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? [part.trim(), ""] : [part.slice(0, index).trim(), part.slice(index + 1).trim()];
  }));
  const timestamp = fields.t;
  const supplied = liveKey ? fields.li : fields.te;
  if (!timestamp || !supplied || !/^\d+$/.test(timestamp) || !/^[0-9a-f]+$/i.test(supplied)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > SIGNATURE_TOLERANCE_SECONDS) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex"), "hex");
  const given = Buffer.from(supplied, "hex");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Builds a valid header for tests and for the sandbox replay script. */
export function signPaymongoBody(rawBody: string, secret: string, liveKey: boolean, timestamp = Math.floor(Date.now() / 1000)): string {
  const signature = createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");
  return liveKey ? `t=${timestamp},te=,li=${signature}` : `t=${timestamp},te=${signature},li=`;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export type WebhookAction =
  | { kind: "activate"; eventId: string; userId: string; planId: PlanId; checkoutSessionId: string; paymentId: string; paymentIntentId: string; paymentMethod: string; amount: number; periodDays: number }
  | { kind: "failed"; eventId: string; paymentIntentId: string; paymentId: string; message: string }
  | { kind: "refund"; eventId: string; paymentId: string; amount: number }
  | { kind: "ignore"; reason: string }
  | { kind: "reject"; status: number; error: string };

interface InterpretOptions {
  secret: string;
  liveKey: boolean;
  env?: Record<string, string | undefined>;
  nowSeconds?: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function interpretPaymongoWebhook(rawBody: string, signatureHeader: string | null, options: InterpretOptions): WebhookAction {
  if (rawBody.length > 250_000) return { kind: "reject", status: 413, error: "Payload is too large." };
  // Nothing in the body is trusted until the signature over the exact raw bytes checks out.
  if (!signatureHeader || !verifyPaymongoSignature(rawBody, signatureHeader, options.secret, options.liveKey, options.nowSeconds)) {
    return { kind: "reject", status: 401, error: "Invalid webhook signature." };
  }
  let payload: Record<string, any>;
  try { payload = JSON.parse(rawBody) as Record<string, any>; } catch { return { kind: "reject", status: 400, error: "Invalid JSON." }; }

  const envelope = payload.data?.attributes ?? payload.data ?? payload;
  const liveMode = Boolean(envelope.livemode ?? payload.livemode);
  if (options.liveKey !== liveMode) return { kind: "reject", status: 400, error: "Payment mode mismatch." };

  const eventId = typeof payload.data?.id === "string" ? payload.data.id : typeof payload.id === "string" ? payload.id : "";
  const eventType = typeof envelope.type === "string" ? envelope.type : typeof payload.type === "string" ? payload.type : "";
  if (!eventId) return { kind: "reject", status: 400, error: "Missing event ID." };
  const resource = envelope.data ?? payload.data?.data ?? {};
  const attributes = resource.attributes ?? {};

  if (eventType === "payment.refund.updated") {
    if (attributes.status !== "succeeded") return { kind: "ignore", reason: "Refund is not final yet." };
    const paymentId = typeof attributes.payment_id === "string" ? attributes.payment_id : "";
    const amount = Number(attributes.amount);
    if (!paymentId || !Number.isSafeInteger(amount) || amount <= 0) return { kind: "reject", status: 400, error: "Refund details are incomplete." };
    return { kind: "refund", eventId, paymentId, amount };
  }

  if (eventType === "payment.failed") {
    // A failed attempt is recorded for the member's history. It never changes membership.
    const paymentIntentId = typeof attributes.payment_intent_id === "string" ? attributes.payment_intent_id : "";
    if (!paymentIntentId) return { kind: "ignore", reason: "Failed payment is not linked to a checkout." };
    const message = String(attributes.failed_message ?? attributes.failed_code ?? "The payment was not completed.").slice(0, 300);
    return { kind: "failed", eventId, paymentIntentId, paymentId: typeof resource.id === "string" ? resource.id : "", message };
  }

  if (eventType !== "checkout_session.payment.paid") return { kind: "ignore", reason: `Event ${eventType || "unknown"} is not used.` };

  const metadata = attributes.metadata ?? {};
  const userId = typeof metadata.user_id === "string" ? metadata.user_id : "";
  const planId = metadata.plan_id;
  const payments: any[] = Array.isArray(attributes.payments) ? attributes.payments : [];
  const paid = payments.find((payment) => (payment?.attributes?.status ?? payment?.status) === "paid");
  const paidAttributes = paid?.attributes ?? paid ?? {};
  const intent = attributes.payment_intent ?? {};
  const amount = Number(paidAttributes.amount ?? intent.attributes?.amount);
  const currency = String(paidAttributes.currency ?? intent.attributes?.currency ?? "");
  const paymentId = typeof paid?.id === "string" ? paid.id : "";
  const checkoutSessionId = typeof resource.id === "string" ? resource.id : "";

  if (!isUuid(userId) || !isPlanId(planId) || !checkoutSessionId || !paymentId) return { kind: "reject", status: 400, error: "Payment metadata is incomplete." };
  const expected = planPricePhp(planId, options.env) * 100;
  if (currency !== "PHP" || amount !== expected || Number(metadata.expected_amount) !== amount) {
    return { kind: "reject", status: 400, error: "Payment amount did not match the membership plan." };
  }
  return {
    kind: "activate",
    eventId,
    userId,
    planId,
    checkoutSessionId,
    paymentId,
    paymentIntentId: typeof intent.id === "string" ? intent.id : typeof paidAttributes.payment_intent_id === "string" ? paidAttributes.payment_intent_id : "",
    paymentMethod: typeof paidAttributes.source?.type === "string" ? paidAttributes.source.type : "",
    amount,
    periodDays: PLANS[planId].periodDays,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Maps an action to the database function that stores it. Each function is idempotent by event ID. */
export function rpcFor(action: WebhookAction): { name: string; args: Record<string, unknown> } | null {
  switch (action.kind) {
    case "activate":
      return {
        name: "interviewmate_record_payment",
        args: {
          p_event_id: action.eventId,
          p_user_id: action.userId,
          p_plan_id: action.planId,
          p_checkout_session_id: action.checkoutSessionId,
          p_payment_id: action.paymentId,
          p_payment_intent_id: action.paymentIntentId,
          p_payment_method: action.paymentMethod,
          p_amount: action.amount,
          p_period_days: action.periodDays,
        },
      };
    case "failed":
      return { name: "interviewmate_record_failed_payment", args: { p_event_id: action.eventId, p_payment_intent_id: action.paymentIntentId, p_payment_id: action.paymentId, p_failure_message: action.message } };
    case "refund":
      return { name: "process_interviewmate_refund", args: { p_event_id: action.eventId, p_payment_id: action.paymentId, p_refund_amount: action.amount } };
    default:
      return null;
  }
}
