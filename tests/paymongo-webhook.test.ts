import { describe, expect, it } from "vitest";
import { interpretPaymongoWebhook, rpcFor, signPaymongoBody, verifyPaymongoSignature } from "../netlify/lib/paymongo";
import { configuredPaymentMethods, planPricePhp } from "../netlify/lib/plans";
import { displayStatus } from "../netlify/lib/billing-history";

const SECRET = "whsk_test_secret";
const USER = "11111111-1111-4111-8111-111111111111";

function paidEvent(overrides: { amount?: number; currency?: string; expected?: string; plan?: string; livemode?: boolean; user?: string } = {}) {
  const amount = overrides.amount ?? 39900;
  return JSON.stringify({
    data: {
      id: "evt_paid_1",
      type: "event",
      attributes: {
        type: "checkout_session.payment.paid",
        livemode: overrides.livemode ?? false,
        data: {
          id: "cs_123",
          type: "checkout_session",
          attributes: {
            metadata: { user_id: overrides.user ?? USER, plan_id: overrides.plan ?? "pro-monthly", expected_amount: overrides.expected ?? String(amount) },
            payment_intent: { id: "pi_123", attributes: { amount, currency: overrides.currency ?? "PHP" } },
            payments: [
              { id: "pay_failed", attributes: { status: "failed", amount, currency: "PHP" } },
              { id: "pay_123", attributes: { status: "paid", amount, currency: overrides.currency ?? "PHP", source: { type: "qrph" } } },
            ],
          },
        },
      },
    },
  });
}

function run(body: string, opts: { liveKey?: boolean; header?: string | null; env?: Record<string, string> } = {}) {
  const liveKey = opts.liveKey ?? false;
  const header = opts.header === undefined ? signPaymongoBody(body, SECRET, liveKey) : opts.header;
  return interpretPaymongoWebhook(body, header, { secret: SECRET, liveKey, env: opts.env ?? {} });
}

describe("PayMongo signature", () => {
  it("accepts a fresh test-mode signature and rejects tampering", () => {
    const body = paidEvent();
    const header = signPaymongoBody(body, SECRET, false);
    expect(verifyPaymongoSignature(body, header, SECRET, false)).toBe(true);
    expect(verifyPaymongoSignature(body.replace("39900", "100"), header, SECRET, false)).toBe(false);
    expect(verifyPaymongoSignature(body, header, "wrong", false)).toBe(false);
  });

  it("uses the live signature only for a live key", () => {
    const body = paidEvent();
    expect(verifyPaymongoSignature(body, signPaymongoBody(body, SECRET, false), SECRET, true)).toBe(false);
    expect(verifyPaymongoSignature(body, signPaymongoBody(body, SECRET, true), SECRET, true)).toBe(true);
  });

  it("rejects old signatures (replay window is five minutes)", () => {
    const body = paidEvent();
    const old = Math.floor(Date.now() / 1000) - 6 * 60;
    expect(verifyPaymongoSignature(body, signPaymongoBody(body, SECRET, false, old), SECRET, false)).toBe(false);
  });

  it("rejects a missing or malformed header before reading the body", () => {
    expect(run("not json", { header: null })).toMatchObject({ kind: "reject", status: 401 });
    expect(run(paidEvent(), { header: "t=abc,te=zz" })).toMatchObject({ kind: "reject", status: 401 });
  });
});

describe("PayMongo event rules", () => {
  it("activates only for a matching paid checkout", () => {
    const action = run(paidEvent());
    expect(action).toMatchObject({ kind: "activate", userId: USER, planId: "pro-monthly", paymentId: "pay_123", paymentIntentId: "pi_123", paymentMethod: "qrph", amount: 39900, periodDays: 30 });
    expect(rpcFor(action)?.name).toBe("interviewmate_record_payment");
  });

  it("rejects wrong amount, currency, metadata amount, plan or user", () => {
    expect(run(paidEvent({ amount: 100 }))).toMatchObject({ kind: "reject", status: 400 });
    expect(run(paidEvent({ currency: "USD" }))).toMatchObject({ kind: "reject", status: 400 });
    expect(run(paidEvent({ expected: "100" }))).toMatchObject({ kind: "reject", status: 400 });
    expect(run(paidEvent({ plan: "lifetime" }))).toMatchObject({ kind: "reject", status: 400 });
    expect(run(paidEvent({ user: "not-a-uuid" }))).toMatchObject({ kind: "reject", status: 400 });
  });

  it("rejects test events on a live key and live events on a test key", () => {
    expect(run(paidEvent({ livemode: false }), { liveKey: true })).toMatchObject({ kind: "reject", error: "Payment mode mismatch." });
    expect(run(paidEvent({ livemode: true }), { liveKey: false })).toMatchObject({ kind: "reject", error: "Payment mode mismatch." });
  });

  it("follows an owner price override for the expected amount", () => {
    expect(run(paidEvent({ amount: 29900 }), { env: { BILLING_PRO_MONTHLY_PHP: "299" } })).toMatchObject({ kind: "activate", amount: 29900 });
    expect(planPricePhp("pro-annual", { BILLING_PRO_ANNUAL_PHP: "-5" })).toBe(3990);
  });

  it("records failed payments without activating", () => {
    const body = JSON.stringify({ data: { id: "evt_fail", attributes: { type: "payment.failed", livemode: false, data: { id: "pay_9", attributes: { payment_intent_id: "pi_123", failed_message: "Insufficient balance" } } } } });
    const action = run(body);
    expect(action).toEqual({ kind: "failed", eventId: "evt_fail", paymentIntentId: "pi_123", paymentId: "pay_9", message: "Insufficient balance" });
    expect(rpcFor(action)?.name).toBe("interviewmate_record_failed_payment");
  });

  it("handles final refunds and waits on pending ones", () => {
    const refund = (status: string) => JSON.stringify({ data: { id: "evt_ref", attributes: { type: "payment.refund.updated", livemode: false, data: { attributes: { status, payment_id: "pay_123", amount: 39900 } } } } });
    expect(run(refund("succeeded"))).toEqual({ kind: "refund", eventId: "evt_ref", paymentId: "pay_123", amount: 39900 });
    expect(run(refund("pending"))).toMatchObject({ kind: "ignore" });
  });

  it("ignores events it does not use, so PayMongo stops retrying", () => {
    const body = JSON.stringify({ data: { id: "evt_x", attributes: { type: "payment.paid", livemode: false, data: {} } } });
    expect(run(body)).toMatchObject({ kind: "ignore" });
    expect(rpcFor({ kind: "ignore", reason: "" })).toBeNull();
  });
});

describe("payment settings and history", () => {
  it("keeps only known payment methods and defaults to QR Ph", () => {
    expect(configuredPaymentMethods({})).toEqual(["qrph"]);
    expect(configuredPaymentMethods({ PAYMONGO_PAYMENT_METHOD_TYPES: "qrph, GCASH,paymaya,bitcoin,gcash" })).toEqual(["qrph", "gcash", "paymaya"]);
  });

  it("shows an old unpaid checkout as not completed", () => {
    const now = Date.parse("2026-12-09T12:00:00Z");
    expect(displayStatus({ status: "pending", created_at: "2026-12-09T11:00:00Z" }, now)).toBe("pending");
    expect(displayStatus({ status: "pending", created_at: "2026-12-07T11:00:00Z" }, now)).toBe("not_completed");
    expect(displayStatus({ status: "failed", created_at: "2026-12-01T11:00:00Z" }, now)).toBe("failed");
  });
});
