import { afterEach, describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_COOKIE_NAME,
  createAdminSessionToken,
  createOAuthStateBundle,
  resolveSafeRedirectTarget,
  validateOAuthRedirectUri,
  verifyAdminRequest,
  verifyAdminSessionToken,
  verifyOAuthStateCallback,
  verifyAdminCookieValue,
  isAdminAuthRequired,
} from "./auth-security";
import {
  resolveSafeInternalRedirect,
  sanitizePaymentRedirectUrl,
} from "./url-safe";

describe("Anti Open-Redirect & Redirect Allowlist — netti.id", () => {
  const maliciousPayloads = [
    "https://evil.io",
    "http://evil.io/phish",
    "//evil.io",
    "///evil.io/path",
    "/\\evil.io",
    "/%2f%2fevil.io",
    "/%5cevil.io",
    "https://netti.id@evil.io/login",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "/admin\r\nLocation: https://evil.io",
  ];

  it("blocks every external, protocol-relative, backslash, encoded-slash, and dangerous-scheme redirect", () => {
    for (const payload of maliciousPayloads) {
      expect(resolveSafeInternalRedirect(payload, "/admin/website/banners")).toBe(
        "/admin/website/banners",
      );
      const serverCheck = resolveSafeRedirectTarget(payload, {
        fallback: "/admin/website/banners",
      });
      expect(serverCheck.rejected).toBe(true);
      expect(serverCheck.safeUrl).toBe("/admin/website/banners");
    }
  });

  it("permits valid internal relative paths with query strings and hashes", () => {
    const allowed = [
      "/admin/website/banners",
      "/katalog?brand=Moell&page=2",
      "/produk/ML-BLT080#varian",
      "/checkout",
    ];
    for (const path of allowed) {
      expect(resolveSafeInternalRedirect(path, "/")).toBe(path);
      const serverCheck = resolveSafeRedirectTarget(path, { fallback: "/" });
      expect(serverCheck.rejected).toBe(false);
      expect(serverCheck.safeUrl).toBe(path);
    }
  });

  it("enforces explicit origin allowlist when external origins are configured", () => {
    const opts = {
      fallback: "/",
      allowedOrigins: ["https://netti.id"],
    };
    expect(resolveSafeRedirectTarget("https://netti.id/katalog", opts)).toEqual({
      safeUrl: "https://netti.id/katalog",
      rejected: false,
    });
    expect(resolveSafeRedirectTarget("https://netti.id.evil.io/katalog", opts).rejected).toBe(
      true,
    );
    expect(resolveSafeRedirectTarget("https://evil.io/katalog", opts).rejected).toBe(true);
  });

  it("restricts payment redirect links strictly to official Midtrans HTTPS hosts", () => {
    expect(
      sanitizePaymentRedirectUrl("https://app.midtrans.com/snap/v2/vtweb/12345"),
    ).toBe("https://app.midtrans.com/snap/v2/vtweb/12345");
    expect(
      sanitizePaymentRedirectUrl("https://app.sandbox.midtrans.com/snap/v2/vtweb/abc"),
    ).toBe("https://app.sandbox.midtrans.com/snap/v2/vtweb/abc");
    expect(sanitizePaymentRedirectUrl("https://evil.io/snap/v2/vtweb/abc")).toBeNull();
    expect(sanitizePaymentRedirectUrl("https://app.midtrans.com.evil.io/snap")).toBeNull();
    expect(sanitizePaymentRedirectUrl("http://app.midtrans.com/snap")).toBeNull();
    expect(sanitizePaymentRedirectUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("OAuth State CSRF & Redirect URI Allowlist", () => {
  const secret = "test-oauth-hmac-secret-2026-strong";

  it("generates CSPRNG state, sanitizes unsafe returnTo, and verifies matching callback state", () => {
    const now = Date.parse("2026-12-14T10:00:00.000Z");
    const bundle = createOAuthStateBundle(secret, {
      returnTo: "https://evil.io/hijack",
      nowMs: now,
    });
    expect(bundle.state.length).toBeGreaterThanOrEqual(32);
    expect(bundle.safeReturnTo).toBe("/");

    const ok = verifyOAuthStateCallback(
      secret,
      bundle.signedCookieValue,
      bundle.state,
      now + 30_000,
    );
    expect(ok.valid).toBe(true);
    expect(ok.safeReturnTo).toBe("/");

    // Reject CSRF mismatch
    const csrf = verifyOAuthStateCallback(
      secret,
      bundle.signedCookieValue,
      "attacker-forged-state",
      now + 30_000,
    );
    expect(csrf.valid).toBe(false);

    // Reject expired state
    const expired = verifyOAuthStateCallback(
      secret,
      bundle.signedCookieValue,
      bundle.state,
      now + 20 * 60_000,
    );
    expect(expired.valid).toBe(false);

    // Reject tampered cookie signature
    const tampered = verifyOAuthStateCallback(
      secret,
      `${bundle.signedCookieValue}x`,
      bundle.state,
      now + 30_000,
    );
    expect(tampered.valid).toBe(false);
  });

  it("validates OAuth redirect_uri strictly against exact allowlist", () => {
    const allowlist = [
      "https://netti.id/api/auth/callback/google",
      "http://127.0.0.1:3001/api/auth/callback/google",
    ];
    expect(
      validateOAuthRedirectUri("https://netti.id/api/auth/callback/google", allowlist),
    ).toBe(true);
    expect(
      validateOAuthRedirectUri("https://evil.io/api/auth/callback/google", allowlist),
    ).toBe(false);
    expect(
      validateOAuthRedirectUri(
        "https://netti.id/api/auth/callback/google?next=https://evil.io",
        allowlist,
      ),
    ).toBe(false);
  });
});

describe("Admin Session Integrity & Route Authorization", () => {
  const prevSecret = process.env.WEBSITE_ADMIN_API_SECRET;
  const prevRequire = process.env.REQUIRE_ADMIN_AUTH;

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.WEBSITE_ADMIN_API_SECRET;
    else process.env.WEBSITE_ADMIN_API_SECRET = prevSecret;
    if (prevRequire === undefined) delete process.env.REQUIRE_ADMIN_AUTH;
    else process.env.REQUIRE_ADMIN_AUTH = prevRequire;
  });

  it("blocks unauthorized admin requests and accepts valid signed HttpOnly session cookie or secret header", () => {
    const secret = "super-secret-admin-key-2026";
    process.env.WEBSITE_ADMIN_API_SECRET = secret;

    // 1. Unauthenticated request must be denied
    const anonReq = new Request("http://127.0.0.1:3001/api/admin/website/banners");
    expect(verifyAdminRequest(anonReq).authorized).toBe(false);

    // 2. Signed session cookie must be authorized
    const token = createAdminSessionToken(secret);
    expect(verifyAdminSessionToken(secret, token).valid).toBe(true);
    const cookieReq = new Request("http://127.0.0.1:3001/api/admin/website/banners", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE_NAME}=${token}` },
    });
    expect(verifyAdminRequest(cookieReq).authorized).toBe(true);

    // 3. Tampered cookie must be denied
    const badCookieReq = new Request("http://127.0.0.1:3001/api/admin/website/banners", {
      headers: { cookie: `${ADMIN_SESSION_COOKIE_NAME}=${token}tampered` },
    });
    expect(verifyAdminRequest(badCookieReq).authorized).toBe(false);

    // 4. Valid Bearer / x-admin-secret header must be authorized
    const headerReq = new Request("http://127.0.0.1:3001/api/admin/website/banners", {
      headers: { authorization: `Bearer ${secret}` },
    });
    expect(verifyAdminRequest(headerReq).authorized).toBe(true);
  });

  it("fails closed when WEBSITE_ADMIN_API_SECRET is missing, even outside production", () => {
    const secret = "secret-used-before-removal-2026";
    const token = createAdminSessionToken(secret);
    delete process.env.WEBSITE_ADMIN_API_SECRET;
    delete process.env.REQUIRE_ADMIN_AUTH;

    const anonReq = new Request("http://127.0.0.1:3001/api/admin/website/banners");
    const result = verifyAdminRequest(anonReq);

    expect(result.authorized).toBe(false);
    expect(result.reason).toContain("WEBSITE_ADMIN_API_SECRET");
    expect(isAdminAuthRequired()).toBe(true);
    expect(verifyAdminCookieValue(token).authorized).toBe(false);
  });
});
