// The business's public contact email, from VITE_SUPPORT_EMAIL. The same variable is read when the
// site is built (Privacy, Terms and Refunds pages) and by the server here. GCash payments open only
// when it is set, so every paying member has a real way to ask for help or a refund.

export function supportEmail(env: Record<string, string | undefined> = process.env): string | null {
  const value = env.VITE_SUPPORT_EMAIL?.trim() ?? "";
  return value.length <= 254 && /^[^\s@<>"'()]+@[^\s@<>"'()]+\.[A-Za-z]{2,}$/.test(value) ? value : null;
}
