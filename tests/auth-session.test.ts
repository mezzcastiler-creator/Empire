// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const KEY = "interviewmate.auth.session.v1";
const stored = (expiresInS: number) => ({ access_token: "old-access", refresh_token: "old-refresh", expires_at: Math.floor(Date.now() / 1000) + expiresInS, user: { id: "u1", email: "a@example.com" } });

async function loadAuth() {
  vi.resetModules();
  vi.stubEnv("VITE_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "public-anon-key");
  return import("../src/lib/auth");
}
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("keeping people signed in", () => {
  it("refreshes an expired session with the refresh token", async () => {
    localStorage.setItem(KEY, JSON.stringify(stored(-10)));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(200, { access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600, user: { id: "u1" } })));
    const auth = await loadAuth();
    const s = await auth.restoreSession();
    expect(s?.access_token).toBe("new-access");
    expect(JSON.parse(localStorage.getItem(KEY) ?? "{}").refresh_token).toBe("new-refresh");
  });

  it("does NOT sign the person out when the internet drops during a refresh", async () => {
    localStorage.setItem(KEY, JSON.stringify(stored(-10)));
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const auth = await loadAuth();
    const s = await auth.restoreSession();
    expect(s?.user.id).toBe("u1");
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });

  it("keeps the session when the account service has a temporary error (5xx)", async () => {
    localStorage.setItem(KEY, JSON.stringify(stored(3000)));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(503, { msg: "unavailable" })));
    const auth = await loadAuth();
    expect((await auth.restoreSession())?.user.id).toBe("u1");
  });

  it("signs out when the account service rejects the token (revoked or deleted account)", async () => {
    localStorage.setItem(KEY, JSON.stringify(stored(-10)));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(400, { error_description: "Invalid Refresh Token" })));
    const auth = await loadAuth();
    expect(await auth.restoreSession()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("turns a network failure on sign-in into a clear message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const auth = await loadAuth();
    await expect(auth.signInAccount("a@example.com", "password123")).rejects.toThrow(/couldn't reach the account service/i);
  });
});
