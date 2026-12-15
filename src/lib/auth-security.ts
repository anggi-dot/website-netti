import crypto from "node:crypto";
import { timingSafeStringEqual } from "./security";
import { parseSafeInternalRedirect, resolveSafeInternalRedirect } from "./url-safe";

export const ADMIN_SESSION_COOKIE_NAME = "netti_admin_session";
export const OAUTH_STATE_COOKIE_NAME = "netti_oauth_state";

const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const OAUTH_STATE_TTL_SECONDS = 10 * 60; // 10 minutes

export interface SafeRedirectOptions {
  fallback?: string;
  allowedOrigins?: readonly string[];
}

/**
 * Server-side strict redirect validator (Anti Open-Redirect).
 * - By default allows ONLY validated internal relative paths starting with `/`.
 * - Rejects `https://evil.io`, `//evil.io`, `/\evil.io`, `/%2f%2fevil.io`, `javascript:`, `data:`.
 * - Optionally permits exact-origin matches from an explicit `allowedOrigins` list.
 */
export function resolveSafeRedirectTarget(
  rawTarget: string | null | undefined,
  options: SafeRedirectOptions = {},
): { safeUrl: string; rejected: boolean } {
  const fallback = resolveSafeInternalRedirect(options.fallback ?? "/", "/");
  if (!rawTarget || typeof rawTarget !== "string") {
    return { safeUrl: fallback, rejected: false };
  }

  const trimmed = rawTarget.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed) || trimmed.includes("\\")) {
    return { safeUrl: fallback, rejected: true };
  }

  // Case 1: Internal relative path
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    const validated = parseSafeInternalRedirect(trimmed);
    if (validated !== null) {
      return { safeUrl: validated, rejected: false };
    }
    return { safeUrl: fallback, rejected: true };
  }

  // Case 2: Explicit allowlisted external origins only
  const allowedOrigins = (options.allowedOrigins ?? [])
    .map((o) => {
      try {
        return new URL(o).origin;
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  if (allowedOrigins.length > 0) {
    try {
      const parsed = new URL(trimmed);
      if (
        (parsed.protocol === "https:" || parsed.protocol === "http:") &&
        !parsed.username &&
        !parsed.password &&
        allowedOrigins.includes(parsed.origin)
      ) {
        return { safeUrl: parsed.toString(), rejected: false };
      }
    } catch {
      // fall through to reject
    }
  }

  return { safeUrl: fallback, rejected: true };
}

function signHmacPayload(secret: string, payloadB64: string): string {
  return crypto.createHmac("sha256", secret).update(payloadB64, "utf8").digest("base64url");
}

function getAdminSigningSecret(): string {
  return process.env.WEBSITE_ADMIN_API_SECRET?.trim() ?? "";
}

export function isAdminAuthRequired(): boolean {
  if (process.env.NODE_ENV === "production") return true;
  if (process.env.REQUIRE_ADMIN_AUTH?.trim().toLowerCase() === "true") return true;
  return Boolean(getAdminSigningSecret());
}

/**
 * Creates an HMAC-SHA256 signed Admin Session token stored in an HttpOnly cookie.
 */
export function createAdminSessionToken(
  secret: string,
  ttlSeconds = ADMIN_SESSION_TTL_SECONDS,
  nowMs = Date.now(),
): string {
  const payload = {
    role: "ADMIN" as const,
    nonce: crypto.randomBytes(16).toString("base64url"),
    iat: Math.floor(nowMs / 1000),
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signHmacPayload(secret, payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(
  secret: string,
  token: string | null | undefined,
  nowMs = Date.now(),
): { valid: boolean; reason?: string } {
  if (!secret || !token || typeof token !== "string") {
    return { valid: false, reason: "Sesi admin tidak tersedia." };
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "Format token sesi admin tidak valid." };
  }
  const [payloadB64, receivedSig] = parts;
  if (!payloadB64 || !receivedSig) {
    return { valid: false, reason: "Token sesi admin tidak lengkap." };
  }
  const expectedSig = signHmacPayload(secret, payloadB64);
  if (!timingSafeStringEqual(expectedSig, receivedSig)) {
    return { valid: false, reason: "Tanda tangan sesi admin tidak cocok." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as { role?: unknown; exp?: unknown };
    if (parsed.role !== "ADMIN") {
      return { valid: false, reason: "Peran sesi tidak memiliki izin admin." };
    }
    const nowSec = Math.floor(nowMs / 1000);
    if (typeof parsed.exp !== "number" || parsed.exp <= nowSec) {
      return { valid: false, reason: "Sesi admin sudah kedaluwarsa. Silakan login ulang." };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: "Payload sesi admin rusak." };
  }
}

export function extractCookieValue(
  cookieHeader: string | null | undefined,
  cookieName: string,
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    if (key === cookieName) {
      return pair.slice(idx + 1).trim();
    }
  }
  return null;
}

/**
 * Verifies admin authorization for sensitive /admin/** pages & /api/admin/** routes.
 * Accepts either:
 *  1) Signed HttpOnly `netti_admin_session` cookie (preferred for browser CMS UI), OR
 *  2) Constant-time `x-admin-secret` / `Authorization: Bearer <secret>` header (for automation/scripts).
 * Always fails closed in production or whenever WEBSITE_ADMIN_API_SECRET / REQUIRE_ADMIN_AUTH is active.
 */
export function verifyAdminRequest(request: Request): {
  authorized: boolean;
  reason?: string;
} {
  const secret = getAdminSigningSecret();

  if (!secret) {
    if (process.env.NODE_ENV === "production" || process.env.REQUIRE_ADMIN_AUTH?.trim().toLowerCase() === "true") {
      return {
        authorized: false,
        reason: "WEBSITE_ADMIN_API_SECRET wajib dikonfigurasi untuk mengakses area admin.",
      };
    }
    return { authorized: true };
  }

  // 1. Check signed HttpOnly admin session cookie
  const cookieToken = extractCookieValue(request.headers.get("cookie"), ADMIN_SESSION_COOKIE_NAME);
  if (cookieToken) {
    const sessionCheck = verifyAdminSessionToken(secret, cookieToken);
    if (sessionCheck.valid) {
      return { authorized: true };
    }
  }

  // 2. Check constant-time header secret
  const headerKey = request.headers.get("x-admin-secret")?.trim() ?? "";
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  const bearerKey = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const supplied = headerKey || bearerKey;

  if (supplied && timingSafeStringEqual(supplied, secret)) {
    return { authorized: true };
  }

  return {
    authorized: false,
    reason: "Akses admin memerlukan autentikasi sesi yang sah.",
  };
}

export function verifyAdminCookieValue(cookieValue: string | null | undefined): {
  authorized: boolean;
  reason?: string;
} {
  const secret = getAdminSigningSecret();
  if (!secret) {
    if (process.env.NODE_ENV === "production" || process.env.REQUIRE_ADMIN_AUTH?.trim().toLowerCase() === "true") {
      return {
        authorized: false,
        reason: "WEBSITE_ADMIN_API_SECRET wajib dikonfigurasi untuk mengakses area admin.",
      };
    }
    return { authorized: true };
  }
  const check = verifyAdminSessionToken(secret, cookieValue);
  return { authorized: check.valid, reason: check.reason };
}

/**
 * OAuth 2.0 CSRF `state` generator & constant-time verifier bound to an HttpOnly cookie.
 * Ready for Google/OAuth login integration so callback strictly verifies state before creating any session.
 */
export function createOAuthStateBundle(
  secret: string,
  options: { returnTo?: string | null; ttlSeconds?: number; nowMs?: number } = {},
): { state: string; signedCookieValue: string; safeReturnTo: string } {
  const state = crypto.randomBytes(32).toString("base64url");
  const { safeUrl: safeReturnTo } = resolveSafeRedirectTarget(options.returnTo, {
    fallback: "/",
  });
  const nowSec = Math.floor((options.nowMs ?? Date.now()) / 1000);
  const exp = nowSec + (options.ttlSeconds ?? OAUTH_STATE_TTL_SECONDS);

  const payloadB64 = Buffer.from(
    JSON.stringify({ state, returnTo: safeReturnTo, exp }),
    "utf8",
  ).toString("base64url");
  const sig = signHmacPayload(secret, payloadB64);

  return {
    state,
    signedCookieValue: `${payloadB64}.${sig}`,
    safeReturnTo,
  };
}

export function verifyOAuthStateCallback(
  secret: string,
  signedCookieValue: string | null | undefined,
  callbackState: string | null | undefined,
  nowMs = Date.now(),
): { valid: boolean; safeReturnTo: string; reason?: string } {
  if (!secret || !signedCookieValue || !callbackState) {
    return { valid: false, safeReturnTo: "/", reason: "Parameter state OAuth atau cookie sesi tidak ditemukan." };
  }

  const parts = signedCookieValue.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, safeReturnTo: "/", reason: "Cookie state OAuth tidak valid." };
  }

  const [payloadB64, receivedSig] = parts;
  const expectedSig = signHmacPayload(secret, payloadB64);
  if (!timingSafeStringEqual(expectedSig, receivedSig)) {
    return { valid: false, safeReturnTo: "/", reason: "Integritas cookie state OAuth tidak valid." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as { state?: unknown; returnTo?: unknown; exp?: unknown };

    const nowSec = Math.floor(nowMs / 1000);
    if (typeof parsed.exp !== "number" || parsed.exp <= nowSec) {
      return { valid: false, safeReturnTo: "/", reason: "State OAuth sudah kedaluwarsa." };
    }
    if (typeof parsed.state !== "string" || !timingSafeStringEqual(parsed.state, callbackState.trim())) {
      return { valid: false, safeReturnTo: "/", reason: "Parameter state OAuth tidak cocok (indikasi CSRF)." };
    }

    const { safeUrl } = resolveSafeRedirectTarget(
      typeof parsed.returnTo === "string" ? parsed.returnTo : "/",
      { fallback: "/" },
    );
    return { valid: true, safeReturnTo: safeUrl };
  } catch {
    return { valid: false, safeReturnTo: "/", reason: "Payload state OAuth rusak." };
  }
}

/**
 * Validates an OAuth redirect_uri against an explicit allowlist (exact origin + pathname, no wildcards).
 */
export function validateOAuthRedirectUri(
  candidateUri: string | null | undefined,
  allowedUris: readonly string[],
): boolean {
  if (!candidateUri || typeof candidateUri !== "string") return false;
  try {
    const candidate = new URL(candidateUri.trim());
    if (candidate.protocol !== "https:" && candidate.hostname !== "127.0.0.1" && candidate.hostname !== "localhost") {
      return false;
    }
    if (candidate.hash || candidate.search) return false;
    const normalizedCandidate = `${candidate.origin}${candidate.pathname}`;

    for (const allowedRaw of allowedUris) {
      try {
        const allowed = new URL(allowedRaw.trim());
        const normalizedAllowed = `${allowed.origin}${allowed.pathname}`;
        if (timingSafeStringEqual(normalizedCandidate, normalizedAllowed)) {
          return true;
        }
      } catch {
        continue;
      }
    }
    return false;
  } catch {
    return false;
  }
}
