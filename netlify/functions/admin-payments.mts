// /api/admin-payments: the site owner's review of QR payments.
//   GET  ?status=pending|approved|rejected|all  lists submissions with each member's sign-in email.
//   POST { id, action: "approve" | "reject", note? }  approves (adds Pro days) or rejects one.
// Only accounts listed in the site_admins table get an answer. The database functions check the
// same list again, so a mistake here still cannot approve anything.

import type { Config } from "@netlify/functions";
import { isSameOrigin, json, throttle } from "../lib/guard";
import { callRpc, supabaseAdminConfig, verifiedUser } from "../lib/supabase-admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STATUSES = new Set(["pending", "approved", "rejected", "all"]);

const REVIEW_REPLIES: Record<string, [number, string]> = {
  approved: [200, "Approved. Pro is on for this member."],
  rejected: [200, "Marked as not approved."],
  forbidden: [403, "This page is for the site owner."],
  invalid: [400, "Choose approve or reject."],
  not_found: [404, "That payment was not found."],
  already_approved: [409, "This payment was already approved."],
  already_rejected: [409, "This payment was already marked as not approved."],
  no_member: [409, "This member deleted their account, so there is no one to give Pro to."],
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
    const status = new URL(req.url).searchParams.get("status") ?? "pending";
    if (!STATUSES.has(status)) return json({ error: "Unknown list." }, 400);
    const list = await callRpc(admin, "interviewmate_list_manual_payments", { p_admin_id: user.id, p_status: status, p_limit: 100 });
    if (!list.ok || !Array.isArray(list.data)) return json({ error: "Payments could not be loaded right now." }, 502);
    return json({ payments: list.data });
  }

  const body = await req.json().catch(() => null) as { id?: unknown; action?: unknown; note?: unknown } | null;
  if (!body || typeof body.id !== "string" || !UUID.test(body.id)) return json({ error: "That payment was not found." }, 400);
  if (body.action !== "approve" && body.action !== "reject") return json({ error: "Choose approve or reject." }, 400);
  const note = typeof body.note === "string" ? body.note.slice(0, 200) : null;
  const result = await callRpc(admin, "interviewmate_review_manual_payment", { p_admin_id: user.id, p_id: body.id, p_action: body.action, p_note: note });
  if (!result.ok) return json({ error: "The review could not be saved. Please try again." }, 502);
  const [status, message] = REVIEW_REPLIES[String(result.data)] ?? [502, "The review could not be saved. Please try again."];
  return status === 200 ? json({ result: result.data, message }) : json({ error: message }, status);
};

export const config: Config = {
  path: "/api/admin-payments",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
