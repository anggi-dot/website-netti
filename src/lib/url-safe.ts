/**
 * Browser-safe URL, redirect, payment-link, and alias sanitization utilities (zero Node.js built-ins).
 * Strictly blocks open redirects (https://evil.io, //evil.io, /\evil.io, /%2f%2fevil.io)
 * and dangerous URI schemes (javascript:, vbscript:, data:).
 */

const CONTROL_OR_WHITESPACE_EDGE = /[\u0000-\u001F\u007F]/;

const ALLOWED_PAYMENT_HOSTS = new Set<string>([
  "app.midtrans.com",
  "app.sandbox.midtrans.com",
  "simulator.sandbox.midtrans.com",
  "api.midtrans.com",
  "api.sandbox.midtrans.com",
]);

/**
 * Strictly parses a redirect target (`next`, `returnTo`, `callbackUrl`, `redirect`)
 * into a validated internal relative path, or returns `null` if invalid/malicious.
 * Rejects external domains, protocol-relative `//`, backslash `/\`, encoded slashes,
 * and non-relative schemes (javascript:, data:, vbscript:).
 */
export function parseSafeInternalRedirect(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) return null;
  if (CONTROL_OR_WHITESPACE_EDGE.test(trimmed)) return null;

  // Reject backslashes (IE/browser normalization /\evil.io -> //evil.io)
  if (trimmed.includes("\\")) return null;

  // Must start with a single leading slash (never // or http:// or javascript:)
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;

  // Reject percent-encoded leading slashes or backslashes like /%2f/evil.io or /%5cevil.io
  let decodedPrefix = trimmed;
  try {
    decodedPrefix = decodeURIComponent(trimmed);
  } catch {
    return null;
  }
  if (
    !decodedPrefix.startsWith("/") ||
    decodedPrefix.startsWith("//") ||
    decodedPrefix.includes("\\") ||
    CONTROL_OR_WHITESPACE_EDGE.test(decodedPrefix)
  ) {
    return null;
  }

  try {
    const sentinelOrigin = "https://netti.internal";
    const parsed = new URL(trimmed, sentinelOrigin);
    if (parsed.origin !== sentinelOrigin) return null;
    if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function resolveSafeInternalRedirect(
  raw: string | null | undefined,
  fallback = "/",
): string {
  const safeFallback = parseSafeInternalRedirect(fallback) ?? "/";
  return parseSafeInternalRedirect(raw) ?? safeFallback;
}

/**
 * Validates Midtrans Snap payment redirect URLs against an explicit host allowlist.
 * Returns null if the URL points to an untrusted origin or non-HTTPS scheme.
 */
export function sanitizePaymentRedirectUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_OR_WHITESPACE_EDGE.test(trimmed) || trimmed.includes("\\")) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol === "https:" && ALLOWED_PAYMENT_HOSTS.has(host)) {
      return parsed.toString();
    }
    if (
      process.env.NODE_ENV !== "production" &&
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (host === "127.0.0.1" || host === "localhost")
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeClientHref(
  raw: string | null | undefined,
  options: { allowRelative?: boolean; fallback?: string } = {},
): string {
  const allowRelative = options.allowRelative !== false;
  const fallback = options.fallback ?? "/katalog";
  if (!raw || typeof raw !== "string") return fallback;

  const trimmed = raw.trim();
  if (!trimmed || CONTROL_OR_WHITESPACE_EDGE.test(trimmed) || trimmed.includes("\\")) {
    return fallback;
  }
  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return resolveSafeInternalRedirect(trimmed, fallback);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function normalizeClientReferralAlias(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
}
