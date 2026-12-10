// Server-only Supabase helpers. The service-role key is read from Netlify's environment here
// and never leaves the function; nothing in src/ imports this file.

/** The phrase a member types to delete their account. src/lib/auth.ts uses the same text. */
export const DELETE_CONFIRMATION = "DELETE MY ACCOUNT";

export interface AdminConfig {
  url: string;
  anonKey: string;
  serviceKey: string;
}

export function supabaseAdminConfig(env: Record<string, string | undefined> = process.env): AdminConfig | null {
  const url = env.SUPABASE_URL?.replace(/\/$/, "");
  const anonKey = env.SUPABASE_ANON_KEY;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  return url && anonKey && serviceKey ? { url, anonKey, serviceKey } : null;
}

export function serviceHeaders(config: AdminConfig): Record<string, string> {
  return { apikey: config.serviceKey, Authorization: `Bearer ${config.serviceKey}`, "Content-Type": "application/json" };
}

export function bearerToken(req: Request): string {
  return req.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() ?? "";
}

/** Confirms the caller's Supabase session and returns the user, or null. */
export async function verifiedUser(req: Request, config: AdminConfig): Promise<{ id: string; email?: string } | null> {
  const token = bearerToken(req);
  if (!token || token.length > 4096) return null;
  try {
    const response = await fetch(`${config.url}/auth/v1/user`, { headers: { apikey: config.anonKey, Authorization: `Bearer ${token}` } });
    if (!response.ok) return null;
    const user = await response.json() as { id?: string; email?: string };
    return user.id ? { id: user.id, email: user.email } : null;
  } catch {
    return null;
  }
}

export async function callRpc(config: AdminConfig, name: string, args: Record<string, unknown>): Promise<{ ok: boolean; status: number; data: unknown }> {
  try {
    const response = await fetch(`${config.url}/rest/v1/rpc/${name}`, { method: "POST", headers: serviceHeaders(config), body: JSON.stringify(args) });
    const data = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, data };
  } catch {
    return { ok: false, status: 502, data: null };
  }
}

let adminCache: { value: boolean; until: number } | null = null;

/**
 * Whether at least one site admin exists. Pay by QR opens only when someone can approve payments,
 * so nobody pays into a queue that no one can review. A yes is remembered for 5 minutes and a no
 * for 30 seconds, so adding an admin opens payments within half a minute. Errors count as no.
 */
export async function siteHasAdmin(config: AdminConfig, now = Date.now()): Promise<boolean> {
  if (adminCache && adminCache.until > now) return adminCache.value;
  try {
    const response = await fetch(`${config.url}/rest/v1/site_admins?select=user_id&limit=1`, { headers: serviceHeaders(config) });
    if (!response.ok) return false;
    const rows = await response.json().catch(() => null);
    const value = Array.isArray(rows) && rows.length > 0;
    adminCache = { value, until: now + (value ? 5 * 60 * 1000 : 30 * 1000) };
    return value;
  } catch {
    return false;
  }
}

/** For tests: forget the remembered answer. */
export function resetSiteAdminCache(): void {
  adminCache = null;
}
