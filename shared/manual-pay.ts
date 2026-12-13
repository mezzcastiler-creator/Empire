// Pay by GCash QR: the site owner's own GCash QR, with no payment provider in between. Shared by
// the site and the server, so what a member is shown is exactly what the server accepts.
// A member pays in the GCash app, then sends the Ref. No. from the GCash receipt. The owner finds
// that payment in their own GCash app and approves it at /admin. Sending a reference never
// unlocks anything by itself.

export interface GcashQr {
  id: "gcash";
  label: string;
  /** Path of the QR image under public/. */
  image: string;
  /**
   * The recipient name exactly as GCash shows it to a payer (GCash hides some letters). Read from
   * the QR code itself, so it matches what the payer's GCash app will show before they pay.
   */
  accountName: string;
}

/**
 * The owner's GCash QR. Decoded and checked in v3.14: a GCash (G-Xchange) InstaPay person-to-person
 * QR in which the payer types the amount, recipient "ER**D F.". Do not replace the image or change
 * the name without the owner's say-so.
 */
export const GCASH: GcashQr = {
  id: "gcash",
  label: "GCash",
  image: "/pay/gcash.png",
  accountName: "ER**D F.",
};

/** The only payment method. The database refuses any other. */
export const PAY_METHOD = "gcash" as const;

/** GCash receipts show the Ref. No. as 13 digits in groups, e.g. "1234 567 890123". */
export const REFERENCE_DIGITS = 13;

/** "1234 567 890123" and "1234-567-890123" both become "1234567890123". */
export function normalizeReference(value: string): string {
  return value.replace(/[\s-]+/g, "").toUpperCase();
}

/** Exactly 13 digits (the database checks the same rule). */
export function isValidReference(value: string): boolean {
  return /^\d{13}$/.test(value);
}

/** A plain sentence about what is wrong with a typed reference, or null when it is fine. */
export function referenceProblem(typed: string): string | null {
  const value = normalizeReference(typed);
  if (!value) return "Type the Ref. No. from your GCash receipt.";
  if (/\D/.test(value)) return "The GCash Ref. No. has numbers only. Leave out words like \"Ref. No.\" and any letters.";
  if (value.length !== REFERENCE_DIGITS) return `A GCash Ref. No. has ${REFERENCE_DIGITS} numbers. You typed ${value.length}. Check your receipt again.`;
  return null;
}

/** "1234567890123" → "1234 567 890123", the way the GCash receipt groups it. */
export function formatReference(value: string): string {
  return /^\d{13}$/.test(value) ? `${value.slice(0, 4)} ${value.slice(4, 7)} ${value.slice(7)}` : value;
}

/** Member-facing words for each payment state. */
export const QR_STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for our check",
  approved: "Approved, Pro is on",
  rejected: "Not approved",
  refunded: "Refunded",
};
