export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: AuthUser;
}

const STORAGE_KEY = "interviewmate.auth.session.v1";
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL ?? "").replace(/\/$/, "");
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? "";

export function authConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function headers(accessToken?: string): HeadersInit {
  return {
    apikey: SUPABASE_ANON_KEY,
    "content-type": "application/json",
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  };
}

function normaliseSession(raw: Record<string, unknown>): AuthSession | null {
  const user = raw.user as AuthUser | undefined;
  if (typeof raw.access_token !== "string" || typeof raw.refresh_token !== "string" || !user?.id) return null;
  const expiresIn = typeof raw.expires_in === "number" ? raw.expires_in : 3600;
  const expiresAt = typeof raw.expires_at === "number" ? raw.expires_at : Math.floor(Date.now() / 1000) + expiresIn;
  return { access_token: raw.access_token, refresh_token: raw.refresh_token, expires_at: expiresAt, user };
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private browsing or storage restrictions: authentication still works for this visit.
  }
}

export function readSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (typeof parsed.access_token !== "string" || typeof parsed.refresh_token !== "string" || typeof parsed.expires_at !== "number" || !parsed.user || typeof parsed.user !== "object") return null;
    return parsed as unknown as AuthSession;
  } catch {
    return null;
  }
}

/** An answer from the account service with an HTTP error status (as opposed to no answer at all). */
export class AuthHttpError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const AUTH_TIMEOUT_MS = 20000;

/** fetch with a time limit and one plain-language message for "no connection". */
async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const signal = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(AUTH_TIMEOUT_MS) : undefined;
  try {
    return await fetch(url, { ...init, signal });
  } catch (err) {
    const timedOut = (err as Error)?.name === "TimeoutError" || (err as Error)?.name === "AbortError";
    throw new Error(timedOut ? "The account service took too long to answer. Check your connection and try again." : "We couldn't reach the account service. Check your internet connection and try again.");
  }
}

/** Plain-language messages for the error codes Supabase Auth returns. */
const AUTH_ERROR_TEXT: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check for typos, or use \"Forgot your password?\".",
  invalid_grant: "That email and password don't match. Check for typos, or use \"Forgot your password?\".",
  email_not_confirmed: "Please confirm your email first. Open the link we sent you (check Spam too), or tap \"Resend confirmation email\".",
  user_already_exists: "An account with this email already exists. Sign in instead, or use \"Forgot your password?\".",
  email_exists: "An account with this email already exists. Sign in instead, or use \"Forgot your password?\".",
  weak_password: "That password is too easy to guess. Use at least 8 characters with letters and numbers.",
  same_password: "Your new password must be different from your old one.",
  email_address_invalid: "That email address doesn't look right. Check it and try again.",
  validation_failed: "Please check your email address and password, then try again.",
  signup_disabled: "New sign-ups are switched off on this site right now. Please try again later.",
  email_provider_disabled: "Email sign-up is switched off on this site right now. Please try again later.",
  over_email_send_rate_limit: "Too many emails were sent in a short time. Please wait a few minutes, then try again.",
  over_request_rate_limit: "Too many attempts. Please wait a minute and try again.",
  email_address_not_authorized: "This site can't send emails to that address yet. The site owner needs to finish the email setup in Supabase (custom SMTP). Please try again later.",
  user_banned: "This account is suspended. Please contact support.",
  session_not_found: "Your session has ended. Please sign in again.",
  refresh_token_not_found: "Your session has ended. Please sign in again.",
  otp_expired: "That email link has expired or was already used. Request a new one.",
};

/** Turns a Supabase Auth error body into one sentence a beginner understands. Pure, for tests. */
export function friendlyAuthError(status: number, data: Record<string, unknown>): string {
  const code = typeof data.error_code === "string" ? data.error_code : typeof data.error === "string" ? data.error : "";
  if (code && AUTH_ERROR_TEXT[code]) return AUTH_ERROR_TEXT[code];
  const raw = typeof data.msg === "string" ? data.msg : typeof data.message === "string" ? data.message : typeof data.error_description === "string" ? data.error_description : "";
  if (/invalid login credentials/i.test(raw)) return AUTH_ERROR_TEXT.invalid_credentials;
  if (/email not confirmed/i.test(raw)) return AUTH_ERROR_TEXT.email_not_confirmed;
  if (/already (registered|exists)/i.test(raw)) return AUTH_ERROR_TEXT.user_already_exists;
  if (/not authori[sz]ed/i.test(raw) && /email/i.test(raw)) return AUTH_ERROR_TEXT.email_address_not_authorized;
  if (/password/i.test(raw) && /(weak|short|least|characters)/i.test(raw)) return AUTH_ERROR_TEXT.weak_password;
  if (status === 429) return AUTH_ERROR_TEXT.over_request_rate_limit;
  if (status >= 500) return "The account service had a problem. Please try again in a minute.";
  return raw || "The account service could not complete that request.";
}

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new AuthHttpError(friendlyAuthError(response.status, data), response.status);
  return data;
}

/* ---------- Checks run in the browser before anything is sent ---------- */

const COMMON_PASSWORDS = new Set(["password", "password1", "password123", "12345678", "123456789", "1234567890", "qwerty123", "qwertyuiop", "iloveyou", "11111111", "00000000", "abcd1234", "admin123", "welcome1", "letmein1", "interviewmate"]);

export type PasswordStrength = { score: 0 | 1 | 2 | 3 | 4; label: "Too weak" | "Fair" | "Good" | "Strong"; problems: string[] };

/** Password rules shown while the person types. Sign-up and new passwords need score 2 or more. */
export function checkPassword(password: string, email = ""): PasswordStrength {
  const problems: string[] = [];
  if (password.length < 8) problems.push("Use at least 8 characters.");
  if (!/[a-z]/i.test(password)) problems.push("Add at least one letter.");
  if (!/\d/.test(password)) problems.push("Add at least one number.");
  const local = email.trim().toLowerCase().split("@")[0];
  if (COMMON_PASSWORDS.has(password.toLowerCase()) || (local.length >= 4 && password.toLowerCase().includes(local))) problems.push("Don't use a common password or your email name.");
  if (problems.length) return { score: password.length ? 1 : 0, label: "Too weak", problems };
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (password.length >= 12 && variety >= 3) return { score: 4, label: "Strong", problems };
  if (password.length >= 10 || variety >= 3) return { score: 3, label: "Good", problems };
  return { score: 2, label: "Fair", problems };
}

export function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && email.trim().length <= 254;
}

/** A name needs at least two letters (any language). */
export function validName(name: string): boolean {
  return (name.trim().match(/\p{L}/gu) ?? []).length >= 2 && name.trim().length <= 80;
}

export async function registerAccount(email: string, password: string, fullName: string, referredBy?: string): Promise<{ session: AuthSession | null; needsEmailConfirmation: boolean }> {
  if (!authConfigured()) throw new Error("Account registration is not connected yet. Add the Supabase project URL and public anon key in your Netlify environment variables first.");
  if (!validName(fullName)) throw new Error("Enter your name (at least two letters).");
  if (!validEmail(email)) throw new Error(AUTH_ERROR_TEXT.email_address_invalid);
  const strength = checkPassword(password, email);
  if (strength.score < 2) throw new Error(strength.problems[0] ?? AUTH_ERROR_TEXT.weak_password);
  const response = await authFetch(`${SUPABASE_URL}/auth/v1/signup?redirect_to=${encodeURIComponent(authRedirectUrl())}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email: email.trim().toLowerCase(), password, data: { full_name: fullName.trim().slice(0, 80), referred_by: referredBy || null } }),
  });
  const data = await parseResponse(response);
  // With email confirmation on, Supabase answers an already-registered address with a user that
  // has no identities (so strangers can't test which emails exist). The person typing it is told
  // plainly, because a confirmation email will never arrive for it.
  const user = (data.user && typeof data.user === "object" ? data.user : data) as { identities?: unknown };
  if (Array.isArray(user.identities) && user.identities.length === 0) throw new AuthHttpError(AUTH_ERROR_TEXT.user_already_exists, 422);
  const session = data.session && typeof data.session === "object" ? normaliseSession(data.session as Record<string, unknown>) : normaliseSession(data);
  if (session) saveSession(session);
  return { session, needsEmailConfirmation: !session };
}

export async function signInAccount(email: string, password: string): Promise<AuthSession> {
  if (!authConfigured()) throw new Error("Sign-in is not connected yet. Add the Supabase project URL and public anon key in your Netlify environment variables first.");
  const response = await authFetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  const data = await parseResponse(response);
  const session = normaliseSession(data);
  if (!session) throw new Error("The account service returned an incomplete sign-in session. Please try again.");
  saveSession(session);
  return session;
}

async function fetchUser(accessToken: string): Promise<AuthUser> {
  const response = await authFetch(`${SUPABASE_URL}/auth/v1/user`, { headers: headers(accessToken) });
  const user = await parseResponse(response) as unknown as AuthUser;
  if (!user.id) throw new Error("Session is no longer valid.");
  return user;
}

export async function restoreSession(): Promise<AuthSession | null> {
  if (!authConfigured()) return null;
  const stored = readSession();
  if (!stored) return null;
  try {
    if (stored.expires_at > Math.floor(Date.now() / 1000) + 60) {
      const user = await fetchUser(stored.access_token);
      const valid = { ...stored, user };
      saveSession(valid);
      return valid;
    }
    const response = await authFetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ refresh_token: stored.refresh_token }),
    });
    const data = await parseResponse(response);
    const session = normaliseSession(data);
    if (!session) throw new Error("Could not refresh the sign-in session.");
    saveSession(session);
    return session;
  } catch (err) {
    // Sign out only when the service rejected the session (revoked, expired refresh token, deleted
    // account). A dropped connection or a temporary server error keeps the person signed in; the
    // refresh is tried again later.
    if (err instanceof AuthHttpError && err.status >= 400 && err.status < 500 && err.status !== 429) {
      saveSession(null);
      return null;
    }
    return { ...stored };
  }
}



export async function signOutAccount(session: AuthSession | null): Promise<void> {
  if (session && authConfigured()) {
    try {
      await authFetch(`${SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: headers(session.access_token) });
    } catch {
      // Always clear the local session even if the remote sign-out request fails.
    }
  }
  saveSession(null);
}

export function referralCode(userId: string): string {
  return userId.replace(/-/g, "").slice(0, 10).toUpperCase();
}

export function referredByFromUrl(): string | undefined {
  if (typeof window === "undefined") return undefined;
  const ref = new URLSearchParams(window.location.search).get("ref");
  if (ref && /^[A-Z0-9-]{4,40}$/i.test(ref)) {
    try { sessionStorage.setItem("interviewmate.referral.pending", ref.toUpperCase()); } catch { /* optional */ }
    return ref.toUpperCase();
  }
  try { return sessionStorage.getItem("interviewmate.referral.pending") ?? undefined; } catch { return undefined; }
}

/* ---------- Email links, password recovery, profile and account deletion ---------- */

/** Where Supabase sends people back after they click a link in an email. */
export function authRedirectUrl(): string {
  return typeof window === "undefined" ? "" : `${window.location.origin}/`;
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (!authConfigured()) throw new Error("Password reset is not connected yet. The site owner must connect Supabase first.");
  const response = await authFetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(authRedirectUrl())}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email: email.trim() }),
  });
  // Supabase answers the same way whether or not the address has an account, so nobody can
  // use this form to find out who is registered.
  await parseResponse(response);
}

export async function resendVerification(email: string): Promise<void> {
  if (!authConfigured()) throw new Error("Email verification is not connected yet.");
  const response = await authFetch(`${SUPABASE_URL}/auth/v1/resend?redirect_to=${encodeURIComponent(authRedirectUrl())}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ type: "signup", email: email.trim() }),
  });
  await parseResponse(response);
}

export type AuthRedirect =
  | { kind: "none" }
  | { kind: "signed-in"; type: "signup" | "recovery" | "magiclink" | "email_change" | "invite"; session: AuthSession }
  | { kind: "error"; code: string; message: string };

/**
 * Reads the result of an email link from the URL fragment (`#access_token=…&type=recovery`
 * or `#error=…&error_code=otp_expired`). Pure: pass the hash and it returns what happened.
 */
export function parseAuthRedirect(hash: string): AuthRedirect {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (params.get("error") || params.get("error_code")) {
    const code = params.get("error_code") || params.get("error") || "auth_error";
    const friendly = code === "otp_expired"
      ? "That email link has expired or was already used. Request a new one below."
      : (params.get("error_description") || "That email link could not be used.").replace(/\+/g, " ");
    return { kind: "error", code, message: friendly };
  }
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  const type = params.get("type");
  if (!accessToken || !refreshToken || !type) return { kind: "none" };
  if (!["signup", "recovery", "magiclink", "email_change", "invite"].includes(type)) return { kind: "none" };
  const expiresIn = Number(params.get("expires_in") || 3600);
  const expiresAt = Number(params.get("expires_at")) || Math.floor(Date.now() / 1000) + (Number.isFinite(expiresIn) ? expiresIn : 3600);
  return {
    kind: "signed-in",
    type: type as "signup" | "recovery" | "magiclink" | "email_change" | "invite",
    session: { access_token: accessToken, refresh_token: refreshToken, expires_at: expiresAt, user: { id: "" } },
  };
}

/** Finishes an email link: confirms the token with Supabase, stores the session and cleans the URL. */
export async function completeAuthRedirect(): Promise<AuthRedirect> {
  if (typeof window === "undefined" || !window.location.hash) return { kind: "none" };
  const result = parseAuthRedirect(window.location.hash);
  if (result.kind === "none") return result;
  // Remove tokens from the address bar and browser history straight away.
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  if (result.kind === "error" || !authConfigured()) return result;
  try {
    const user = await fetchUser(result.session.access_token);
    const session = { ...result.session, user };
    saveSession(session);
    return { ...result, session };
  } catch {
    return { kind: "error", code: "invalid_link", message: "That email link is no longer valid. Request a new one below." };
  }
}

async function updateUser(session: AuthSession, body: Record<string, unknown>): Promise<AuthSession> {
  const response = await authFetch(`${SUPABASE_URL}/auth/v1/user`, { method: "PUT", headers: headers(session.access_token), body: JSON.stringify(body) });
  const user = await parseResponse(response) as unknown as AuthUser;
  const next = { ...session, user: { ...session.user, ...user } };
  saveSession(next);
  return next;
}

export function setNewPassword(session: AuthSession, password: string): Promise<AuthSession> {
  const strength = checkPassword(password, session.user.email ?? "");
  if (strength.score < 2) return Promise.reject(new Error(strength.problems[0] ?? AUTH_ERROR_TEXT.weak_password));
  return updateUser(session, { password });
}

export function updateProfileName(session: AuthSession, fullName: string): Promise<AuthSession> {
  const clean = fullName.trim().slice(0, 80);
  if (!validName(clean)) return Promise.reject(new Error("Enter the name you want to use (at least two letters)."));
  return updateUser(session, { data: { full_name: clean } });
}

/** Must match DELETE_CONFIRMATION in netlify/lib/supabase-admin.ts. */
export const DELETE_CONFIRMATION = "DELETE MY ACCOUNT";

export async function deleteAccount(session: AuthSession, confirm: string): Promise<void> {
  const response = await fetch("/api/account-delete", {
    method: "POST",
    headers: { "content-type": "application/json", Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ confirm }),
  });
  const data = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(data.error || "We could not delete the account right now.");
  saveSession(null);
}

/**
 * Supabase's data API with the member's own sign-in token. Row-level security applies, so a
 * member can only reach their own rows. Returns null when accounts are not connected.
 */
export function supabaseDataApi(session: AuthSession | null): { url: string; headers: Record<string, string> } | null {
  if (!session || !authConfigured()) return null;
  return { url: `${SUPABASE_URL}/rest/v1`, headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${session.access_token}`, "content-type": "application/json" } };
}
