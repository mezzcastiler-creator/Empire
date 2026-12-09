import { describe, expect, it } from "vitest";
import { parseAuthRedirect } from "../src/lib/auth";

describe("email link handling (Supabase redirects)", () => {
  it("reads a confirmed sign-up link", () => {
    const result = parseAuthRedirect("#access_token=aaa&refresh_token=bbb&expires_in=3600&token_type=bearer&type=signup");
    expect(result.kind).toBe("signed-in");
    if (result.kind === "signed-in") {
      expect(result.type).toBe("signup");
      expect(result.session.access_token).toBe("aaa");
      expect(result.session.refresh_token).toBe("bbb");
      expect(result.session.expires_at).toBeGreaterThan(Date.now() / 1000);
    }
  });
  it("reads a password recovery link", () => {
    const result = parseAuthRedirect("#access_token=a&refresh_token=b&expires_at=1999999999&type=recovery");
    expect(result.kind === "signed-in" && result.type).toBe("recovery");
    expect(result.kind === "signed-in" && result.session.expires_at).toBe(1999999999);
  });
  it("explains an expired or reused link", () => {
    const result = parseAuthRedirect("#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired");
    expect(result).toMatchObject({ kind: "error", code: "otp_expired" });
    expect(result.kind === "error" && result.message).toMatch(/expired or was already used/);
  });
  it("passes on other errors in plain words", () => {
    const result = parseAuthRedirect("#error=server_error&error_description=Something+went+wrong");
    expect(result).toMatchObject({ kind: "error", message: "Something went wrong" });
  });
  it("ignores hashes that are not auth links", () => {
    expect(parseAuthRedirect("")).toEqual({ kind: "none" });
    expect(parseAuthRedirect("#academy")).toEqual({ kind: "none" });
    expect(parseAuthRedirect("#access_token=a&type=signup")).toEqual({ kind: "none" });
    expect(parseAuthRedirect("#access_token=a&refresh_token=b&type=something-else")).toEqual({ kind: "none" });
  });
});
