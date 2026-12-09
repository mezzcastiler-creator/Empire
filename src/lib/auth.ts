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

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof data.msg === "string" ? data.msg : typeof data.message === "string" ? data.message : typeof data.error_description === "string" ? data.error_description : "The account service could not complete that request.";
    throw new Error(message);
  }
  return data;
}

export async function registerAccount(email: string, password: string, fullName: string, referredBy?: string): Promise<{ session: AuthSession | null; needsEmailConfirmation: boolean }> {
  if (!authConfigured()) throw new Error("Account registration is not connected yet. Add the Supabase project URL and public anon key in your Netlify environment variables first.");
  const response = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email: email.trim(), password, data: { full_name: fullName.trim(), referred_by: referredBy || null } }),
  });
  const data = await parseResponse(response);
  const session = data.session && typeof data.session === "object" ? normaliseSession(data.session as Record<string, unknown>) : normaliseSession(data);
  if (session) saveSession(session);
  return { session, needsEmailConfirmation: !session };
}

export async function signInAccount(email: string, password: string): Promise<AuthSession> {
  if (!authConfigured()) throw new Error("Sign-in is not connected yet. Add the Supabase project URL and public anon key in your Netlify environment variables first.");
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email: email.trim(), password }),
  });
  const data = await parseResponse(response);
  const session = normaliseSession(data);
  if (!session) throw new Error("The account service returned an incomplete sign-in session. Please try again.");
  saveSession(session);
  return session;
}

async function fetchUser(accessToken: string): Promise<AuthUser> {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: headers(accessToken) });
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
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ refresh_token: stored.refresh_token }),
    });
    const data = await parseResponse(response);
    const session = normaliseSession(data);
    if (!session) throw new Error("Could not refresh the sign-in session.");
    saveSession(session);
    return session;
  } catch {
    saveSession(null);
    return null;
  }
}



export async function signOutAccount(session: AuthSession | null): Promise<void> {
  if (session && authConfigured()) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: "POST", headers: headers(session.access_token) });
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
