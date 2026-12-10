// Pay by QR: the site owner's own GCash, Maya or bank QR codes, with no payment provider in between.
// Shared by the site and the server, so the methods a member can pick are exactly the methods the
// server accepts. A member pays, then sends the reference number; the owner checks it in their own
// app and approves it at /admin. Sending a reference never unlocks anything by itself.

export type QrMethodId = "gcash" | "maya" | "bank";

export interface QrMethod {
  id: QrMethodId;
  label: string;
  /** Path of the QR image under public/, e.g. "/pay/gcash.jpg". Empty hides the method. */
  image: string;
  /** Where the member finds the reference number after paying. */
  referenceHint: string;
  /** Optional: the account name as the payer's app shows it, so they can check they pay the right person. */
  accountName?: string;
  /** Optional: an e-wallet number members can send to instead of scanning (digits only, e.g. 09171234567). */
  accountNumber?: string;
}

/** To switch a method on, put its QR image in public/pay/ and its path in `image`. */
export const QR_METHODS: readonly QrMethod[] = [
  {
    id: "gcash",
    label: "GCash",
    image: "/pay/gcash.png",
    referenceHint: "GCash shows a Ref. No. on the receipt after you pay (13 digits).",
    accountName: "ER**D F.",
    accountNumber: "09932636286",
  },
  { id: "maya", label: "Maya", image: "", referenceHint: "Maya shows a Reference ID on the receipt after you pay." },
  { id: "bank", label: "Bank (InstaPay QR)", image: "", referenceHint: "Your bank app shows a reference or trace number on the receipt." },
];

export function enabledQrMethods(methods: readonly QrMethod[] = QR_METHODS): QrMethod[] {
  return methods.filter((method) => method.image.trim() !== "");
}

/** "09932636286" → "0993 263 6286", easier to read and type. */
export function formatMobile(digits: string): string {
  return /^09\d{9}$/.test(digits) ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}` : digits;
}

export function isQrMethodId(value: unknown): value is QrMethodId {
  return value === "gcash" || value === "maya" || value === "bank";
}

/** "1234 567 890123" and "1234-567-890123" both become "1234567890123". */
export function normalizeReference(value: string): string {
  return value.replace(/[\s-]+/g, "").toUpperCase();
}

/** Letters and digits only, 6 to 32 of them (the database checks the same rule). */
export function isValidReference(value: string): boolean {
  return /^[A-Z0-9]{6,32}$/.test(value);
}

/** Member-facing words for each submission state. */
export const QR_STATUS_LABELS: Record<string, string> = {
  pending: "Waiting for review",
  approved: "Approved, Pro is on",
  rejected: "Not approved",
};
