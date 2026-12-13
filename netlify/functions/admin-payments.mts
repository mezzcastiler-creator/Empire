// /api/admin-payments: the site owner's review of GCash payments.
//   GET  ?status=pending|approved|rejected|refunded|all&q=<part of a reference or email>
//        lists payments with each member's sign-in email and the access each approved payment gave.
//   POST { id, action: "approve" | "reject", note? }  approves (adds Pro days) or rejects one.
//   POST { id, action: "refund", requestId, refundPhp, removeDays?, note? }  records a refund the
//        owner already sent from their own GCash; only that payment's days are removed.
// Only accounts listed in the site_admins table get an answer. The database functions check the
// same list again, so a mistake here still cannot approve or refund anything.

import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { callRpc, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["pending", "approved", "rejected", "refunded", "all"]);

const REVIEW_REPLIES: Record<string, [number, string]> = {
  approved: [200, "Approved. Pro is on for this member."],
  rejected: [200, "Marked as not approved."],
  refunded: [200, "Refund recorded. This payment's Pro days were removed; the member's other days stay."],
  partially_refunded: [200, "Partial refund recorded."],
  forbidden: [403, "This page is for the site owner."],
  invalid: [400, "Check the details and try again."],
  not_found: [404, "That payment was not found."],
  already_approved: [409, "This payment was already approved."],
  already_rejected: [409, "This payment was already marked as not approved."],
  already_refunded: [409, "This payment was already fully refunded."],
  already_recorded: [409, "This refund was already recorded. Refresh the list."],
  not_approved: [409, "Only approved payments can be refunded."],
  too_much: [409, "That is more than what is left to refund on this payment."],
  too_many_days: [409, "That is more days than this payment still gives."],
  no_grant: [409, "This payment was approved before v3.14, so its days are not tracked one by one. See docs/QR-PAYMENTS.md, \"Refunds\"."],
  no_member: [409, "This member deleted their account, so there is no one to give Pro to."],
  own_payment: [409, "You can't approve a payment from your own account. Test with a second account."],
};

export default async (req: Request, context?: { ip?: string }) => {
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  if (!isSameOrigin(req)) return json({ error: "Cross-site requests are not allowed." }, 403);
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (!throttle(`admin-pay:${ip}`, 60, 60 * 1000)) return json({ error: "Too many requests. Please wait a moment." }, 429);
  const admin = supabaseAdminConfig();
  if (!admin) return json({ error: "Membership service is not configured." }, 503);
  const user = await verifiedUser(req, admin);
  if (!user) return json({ error: "Please sign in again." }, 401);
  const isAdmin = await callRpc(admin, "interviewmate_is_site_admin", { p_user_id: user.id });
  if (!isAdmin.ok) return json({ error: "Could not check your access right now." }, 502);
  if (isAdmin.data !== true) return json({ error: "This page is for the site owner." }, 403);

  if (req.method === "GET") {
    const params = new URL(req.url).searchParams;
    const status = params.get("status") ?? "pending";
    if (!STATUSES.has(status)) return json({ error: "Unknown list." }, 400);
    // Only characters that appear in a reference number or an email address.
    const search = (params.get("q") ?? "").replace(/[^A-Za-z0-9@._+\s-]/g, "").trim().slice(0, 80);
    const list = await callRpc(admin, "interviewmate_list_manual_payments", { p_admin_id: user.id, p_status: status, p_limit: 100, p_search: search || null });
    if (!list.ok || !Array.isArray(list.data)) return json({ error: "Payments could not be loaded right now." }, 502);
    return json({ payments: list.data });
  }

  const body = await req.json().catch(() => null) as { id?: unknown; action?: unknown; note?: unknown; requestId?: unknown; refundPhp?: unknown; removeDays?: unknown } | null;
  if (!body || typeof body.id !== "string" || !UUID.test(body.id)) return json({ error: "That payment was not found." }, 400);
  const note = typeof body.note === "string" ? body.note.slice(0, 200) : null;
  let result: { ok: boolean; data: unknown };
  if (body.action === "approve" || body.action === "reject") {
    result = await callRpc(admin, "interviewmate_review_manual_payment", { p_admin_id: user.id, p_id: body.id, p_action: body.action, p_note: note });
  } else if (body.action === "refund") {
    const refundPhp = Number(body.refundPhp);
    const removeDays = body.removeDays === undefined ? 0 : Number(body.removeDays);
    if (typeof body.requestId !== "string" || !UUID.test(body.requestId)) return json({ error: "Refresh the page and try again." }, 400);
    if (!Number.isSafeInteger(refundPhp) || refundPhp < 1 || refundPhp > 100000) return json({ error: "Enter the amount you sent back, in whole pesos." }, 400);
    if (!Number.isSafeInteger(removeDays) || removeDays < 0 || removeDays > 365) return json({ error: "Days to remove must be a whole number from 0 to 365." }, 400);
    result = await callRpc(admin, "interviewmate_refund_manual_payment", {
      p_admin_id: user.id, p_request_id: body.requestId, p_payment_id: body.id, p_refund_php: refundPhp, p_remove_days: removeDays, p_note: note,
    });
  } else {
    return json({ error: "Choose approve, reject or refund." }, 400);
  }
  if (!result.ok) return json({ error: "The change could not be saved. Please try again." }, 502);
  const [status, message] = REVIEW_REPLIES[String(result.data)] ?? [502, "The change could not be saved. Please try again."];
  return status === 200 ? json({ result: result.data, message }) : json({ error: message }, status);
};

export const config: Config = {
  path: "/api/admin-payments",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
