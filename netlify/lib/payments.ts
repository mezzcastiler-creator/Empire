// When GCash payments are open. One rule for the plan list (/api/billing-plans) and for the endpoint
// that accepts references (/api/manual-payment), so the site never shows a pay button the server
// would refuse, and never takes a payment it cannot handle.

import { GCASH, type GcashQr } from "../../shared/manual-pay";
import { siteHasAdmin, type AdminConfig } from "./supabase-admin";
import { supportEmail } from "./support";

/** What is still missing before members can pay. */
export type PaymentGap = "accounts" | "qr" | "admin" | "support";

/**
 * GCash payments open only when all four are true: accounts work, the GCash QR is set, at least one
 * admin can approve payments, and members have a support email to write to. Any error counts as
 * "not open", so nobody pays into a queue that no one can review or ask about.
 */
export async function gcashPaymentsStatus(
  admin: AdminConfig | null,
  env: Record<string, string | undefined> = process.env,
  qr: GcashQr = GCASH,
): Promise<{ open: boolean; gaps: PaymentGap[] }> {
  const gaps: PaymentGap[] = [];
  if (!admin || !env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) gaps.push("accounts");
  if (!qr.image.trim() || !qr.accountName.trim()) gaps.push("qr");
  if (!supportEmail(env)) gaps.push("support");
  if (!admin || !(await siteHasAdmin(admin))) gaps.push("admin");
  return { open: gaps.length === 0, gaps };
}
