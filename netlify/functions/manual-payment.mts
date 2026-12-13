// /api/manual-payment: pay by the owner's GCash QR, without a payment provider.
//   POST: a signed-in member sends the 13-digit Ref. No. of a GCash payment they made to the owner's
//         QR. The amount comes from the server's price list. Nothing is unlocked here: the payment
//         waits until the owner finds it in their own GCash app and approves it at /admin.
//   GET:  the member's own payments (read with their own token, so row-level security limits the
//         rows to theirs), and whether they are a site admin with payments to review.

import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { isPlanId, planPricePhp } from "../lib/plans";
import { gcashPaymentsStatus } from "../lib/payments";
import { bearerToken, callRpc, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";
import { PAY_METHOD, normalizeReference, referenceProblem } from "../../shared/manual-pay";

const SUBMIT_ERRORS: Record<string, [number, string]> = {
  invalid: [400, "Check the plan and the 13-digit GCash Ref. No., then try again."],
  duplicate: [409, "This GCash Ref. No. was already sent. If you think this is a mistake, email us with a screenshot of your receipt."],
  too_many: [429, "You already have 3 payments waiting for our check. Please wait until we review them."],
  too_many_today: [429, "You have sent 10 references today. Please wait until tomorrow, or email us if you need help."],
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
      select: "id,plan_id,amount_php,method,reference_code,status,review_note,refunded_php,created_at,reviewed_at",
      order: "created_at.desc",
      limit: "20",
    });
    const rows = await fetch(`${admin.url}/rest/v1/manual_payments?${query.toString()}`, {
      headers: { apikey: admin.anonKey, Authorization: `Bearer ${bearerToken(req)}` },
    }).catch(() => null);
    if (!rows?.ok) return json({ error: "Your payments could not be loaded right now." }, 502);
    const isAdmin = await callRpc(admin, "interviewmate_is_site_admin", { p_user_id: user.id });
    return json({ payments: await rows.json(), isAdmin: isAdmin.ok && isAdmin.data === true });
  }

  // Best-effort burst limit here; the database also refuses more than 3 waiting and 10 a day per member.
  if (!throttle(`qr-submit:${ip}`, 6, 10 * 60 * 1000)) return json({ error: "Too many tries. Please wait a few minutes." }, 429);
  if (!(await gcashPaymentsStatus(admin)).open) return json({ error: "GCash payments are not open yet." }, 503);
  const user = await verifiedUser(req, admin);
  if (!user) return json({ error: "Please sign in again before sending your payment." }, 401);

  const body = await req.json().catch(() => null) as { planId?: unknown; method?: unknown; reference?: unknown } | null;
  if (!body || !isPlanId(body.planId)) return json({ error: "Choose a Pro plan first." }, 400);
  if (body.method !== undefined && body.method !== PAY_METHOD) return json({ error: "We accept GCash only." }, 400);
  const typed = typeof body.reference === "string" ? body.reference.slice(0, 80) : "";
  const problem = referenceProblem(typed);
  if (problem) return json({ error: problem }, 400);

  const reference = normalizeReference(typed);
  const amountPhp = planPricePhp(body.planId);
  const result = await callRpc(admin, "interviewmate_submit_manual_payment", {
    p_user_id: user.id,
    p_plan_id: body.planId,
    p_amount: amountPhp,
    p_method: PAY_METHOD,
    p_reference: reference,
  });
  if (!result.ok) return json({ error: "We could not save your payment right now. Please try again." }, 502);
  if (result.data !== "submitted") {
    const [status, message] = SUBMIT_ERRORS[String(result.data)] ?? [502, "We could not save your payment right now. Please try again."];
    return json({ error: message }, status);
  }
  return json({ status: "pending", planId: body.planId, amountPhp, method: PAY_METHOD, reference }, 201);
};

export const config: Config = {
  path: "/api/manual-payment",
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
