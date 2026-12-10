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

describe("sign-up and sign-in messages people understand", () => {
  it("maps Supabase error codes to plain sentences", async () => {
    const auth = await loadAuth();
    expect(auth.friendlyAuthError(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" })).toMatch(/don't match/);
    expect(auth.friendlyAuthError(400, { error_code: "email_not_confirmed" })).toMatch(/confirm your email/i);
    expect(auth.friendlyAuthError(422, { error_code: "user_already_exists" })).toMatch(/already exists/);
    expect(auth.friendlyAuthError(400, { error_code: "email_address_not_authorized" })).toMatch(/SMTP/);
    expect(auth.friendlyAuthError(429, { error_code: "over_email_send_rate_limit" })).toMatch(/wait a few minutes/);
    expect(auth.friendlyAuthError(400, { msg: "Invalid login credentials" })).toMatch(/don't match/);
    expect(auth.friendlyAuthError(503, {})).toMatch(/try again in a minute/);
  });

  it("shows a wrong password as a plain message, not the raw service text", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(400, { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" })));
    const auth = await loadAuth();
    await expect(auth.signInAccount("a@example.com", "wrong-pass1")).rejects.toThrow(/don't match/);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("tells the person when the email already has an account (confirmation on: empty identities)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json(200, { id: "u9", email: "a@example.com", identities: [] })));
    const auth = await loadAuth();
    await expect(auth.registerAccount("a@example.com", "goodpass123", "Ana Cruz")).rejects.toThrow(/already exists/);
  });

  it("a new account with confirmation on asks for the email link and stores no session", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { id: "u9", email: "new@example.com", identities: [{ id: "i1" }] }));
    vi.stubGlobal("fetch", fetchMock);
    const auth = await loadAuth();
    const result = await auth.registerAccount(" New@Example.com ", "goodpass123", "Ana Cruz");
    expect(result).toEqual({ session: null, needsEmailConfirmation: true });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.email).toBe("new@example.com");
    expect(body.data.full_name).toBe("Ana Cruz");
    expect(String(fetchMock.mock.calls[0][0])).toContain("/auth/v1/signup?redirect_to=");
  });

  it("refuses weak passwords, bad emails and empty names before anything is sent", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const auth = await loadAuth();
    await expect(auth.registerAccount("a@example.com", "short1", "Ana")).rejects.toThrow(/8 characters/);
    await expect(auth.registerAccount("a@example.com", "onlyletters", "Ana")).rejects.toThrow(/number/);
    await expect(auth.registerAccount("a@example.com", "password123", "Ana")).rejects.toThrow(/common password/);
    await expect(auth.registerAccount("not-an-email", "goodpass123", "Ana")).rejects.toThrow(/doesn't look right/);
    await expect(auth.registerAccount("a@example.com", "goodpass123", " 1 ")).rejects.toThrow(/name/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rates password strength", async () => {
    const auth = await loadAuth();
    expect(auth.checkPassword("").score).toBe(0);
    expect(auth.checkPassword("abc").label).toBe("Too weak");
    expect(auth.checkPassword("maria2026x", "maria@example.com").problems[0]).toMatch(/email name/);
    expect(auth.checkPassword("sunrise42").label).toBe("Fair");
    expect(auth.checkPassword("Sunrise42!").label).toBe("Good");
    expect(auth.checkPassword("Sunrise-Coffee-42").label).toBe("Strong");
  });
});
