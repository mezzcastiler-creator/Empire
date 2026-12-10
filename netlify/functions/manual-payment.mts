// /api/manual-payment: pay by QR without a payment provider.
//   POST: a signed-in member sends the reference number of a payment they made to the owner's QR.
//         The amount comes from the server's price list. Nothing is unlocked here: the submission
//         waits until the owner checks it in their own app and approves it at /admin.
//   GET:  the member's own submissions (read with their own token, so row-level security limits
//         the rows to theirs), and whether they are a site admin with payments to review.

import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { isPlanId, planPricePhp } from "../lib/plans";
import { bearerToken, callRpc, siteHasAdmin, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";
import { enabledQrMethods, isValidReference, normalizeReference } from "../../shared/manual-pay";

const SUBMIT_ERRORS: Record<string, [number, string]> = {
  invalid: [400, "Check the plan, the payment method and the reference number, then try again."],
  duplicate: [409, "This reference number was already sent. If you think this is a mistake, contact us with your receipt."],
  too_many: [429, "You already have 3 payments waiting for review. Please wait until they are checked."],
};

export default async (req: Request, context?: { ip?: string }) => {
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  const admin = supabaseAdminConfig();
  if (!admin) return json({ error: "Membership service is not configured." }, 503);

  if (req.method === "GET") {
    if (!throttle(`qr-list:${ip}`, 40, 60 * 1000)) return json({ error: "Too many requests. Please wait a moment." }, 429);
    const user = await verifiedUser(req, admin);
    if (!user) return json({ error: "Please sign in again." }, 401);
    const query = new URLSearchParams({
      select: "id,plan_id,amount_php,method,reference_code,status,review_note,created_at,reviewed_at",
      order: "created_at.desc",
      limit: "20",
    });
    const rows = await fetch(`${admin.url}/rest/v1/manual_payments?${query.toString()}`, {
      headers: { apikey: admin.anonKey, Authorization: `Bearer ${bearerToken(req)}` },
    }).catch(() => null);
    if (!rows?.ok) return json({ error: "Your QR payments could not be loaded right now." }, 502);
    const isAdmin = await callRpc(admin, "interviewmate_is_site_admin", { p_user_id: user.id });
    return json({ payments: await rows.json(), isAdmin: isAdmin.ok && isAdmin.data === true });
  }

  if (!throttle(`qr-submit:${ip}`, 6, 10 * 60 * 1000)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  const methods = enabledQrMethods().map((method) => method.id as string);
  if (!methods.length || !(await siteHasAdmin(admin))) return json({ error: "QR payments are not open yet." }, 503);
  const user = await verifiedUser(req, admin);
  if (!user) return json({ error: "Please sign in again before sending your payment." }, 401);

  const body = await req.json().catch(() => null) as { planId?: unknown; method?: unknown; reference?: unknown } | null;
  const reference = typeof body?.reference === "string" ? normalizeReference(body.reference.slice(0, 80)) : "";
  if (!body || !isPlanId(body.planId)) return json({ error: "Choose a Pro plan first." }, 400);
  if (typeof body.method !== "string" || !methods.includes(body.method)) return json({ error: "Choose how you paid." }, 400);
  if (!isValidReference(reference)) return json({ error: "Enter the reference number from your receipt: letters and numbers only, at least 6." }, 400);

  const amountPhp = planPricePhp(body.planId);
  const result = await callRpc(admin, "interviewmate_submit_manual_payment", {
    p_user_id: user.id,
    p_plan_id: body.planId,
    p_amount: amountPhp,
    p_method: body.method,
    p_reference: reference,
  });
  if (!result.ok) return json({ error: "We could not save your payment right now. Please try again." }, 502);
  if (result.data !== "submitted") {
    const [status, message] = SUBMIT_ERRORS[String(result.data)] ?? [502, "We could not save your payment right now. Please try again."];
    return json({ error: message }, status);
  }
  return json({ status: "pending", planId: body.planId, amountPhp, method: body.method, reference }, 201);
};

export const config: Config = {
  path: "/api/manual-payment",
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
