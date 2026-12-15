import crypto from "node:crypto";

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Generates a cryptographically strong random hex token (CSPRNG).
 */
export function generateSecureToken(byteLength = 24): string {
  return crypto.randomBytes(byteLength).toString("hex");
}

/**
 * Generates a cryptographically strong UUIDv4 identifier.
 */
export function generateSecureId(): string {
  return crypto.randomUUID();
}

/**
 * Constant-time string comparison immune to length-leak timing attacks.
 * Hashes both inputs with SHA-256 to guarantee equal byte lengths before timingSafeEqual.
 */
export function timingSafeStringEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length === 0 || b.length === 0) return false;
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

/**
 * Verifies Midtrans webhook SHA-512 signature in constant time.
 */
export function verifyMidtransWebhookSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
  receivedSignature: string;
}): boolean {
  if (!params.serverKey || !params.receivedSignature) return false;
  const expected = crypto
    .createHash("sha512")
    .update(
      `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`,
      "utf8",
    )
    .digest("hex");
  return timingSafeStringEqual(expected.toLowerCase(), params.receivedSignature.trim().toLowerCase());
}

/**
 * Verifies HMAC-SHA256 request signature (`timestamp.rawBody`) in constant time.
 */
export function verifyHmacRequestSignature(params: {
  secret: string;
  timestamp: string;
  rawBody: string;
  receivedSignature: string;
  maxDriftSeconds?: number;
}): boolean {
  const ts = Number(params.timestamp);
  const maxDrift = params.maxDriftSeconds ?? 300;
  if (!Number.isFinite(ts)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > maxDrift) return false;

  const expected = crypto
    .createHmac("sha256", params.secret)
    .update(`${params.timestamp}.${params.rawBody}`, "utf8")
    .digest("hex");
  return timingSafeStringEqual(expected.toLowerCase(), params.receivedSignature.trim().toLowerCase());
}

/**
 * Recursively detects prototype pollution keys (`__proto__`, `constructor`, `prototype`)
 * in untrusted JSON payloads before processing.
 */
export function hasPrototypePollutionKey(value: unknown, depth = 0): boolean {
  if (depth > 12 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasPrototypePollutionKey(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasPrototypePollutionKey(obj[key], depth + 1)) return true;
  }
  return false;
}

/**
 * Safely parses JSON request body and rejects payloads containing prototype-pollution keys.
 */
export async function parseSafeJsonBody(
  request: Request,
  maxBytes = 65_536,
): Promise<{ ok: true; data: unknown } | { ok: false; code: string; message: string; status: number }> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return {
      ok: false,
      code: "PAYLOAD_TOO_LARGE",
      message: "Ukuran payload melebihi batas aman server.",
      status: 413,
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      code: "INVALID_BODY",
      message: "Gagal membaca body request.",
      status: 400,
    };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      code: "PAYLOAD_TOO_LARGE",
      message: "Ukuran payload melebihi batas aman server.",
      status: 413,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      code: "INVALID_JSON",
      message: "Format JSON tidak valid.",
      status: 400,
    };
  }

  if (hasPrototypePollutionKey(parsed)) {
    return {
      ok: false,
      code: "FORBIDDEN_PAYLOAD_KEY",
      message: "Payload mengandung kunci objek terlarang.",
      status: 400,
    };
  }

  return { ok: true, data: parsed };
}

/**
 * Normalizes a referral alias or slug using NFKC + ASCII fold to prevent
 * Unicode homoglyph / confusable collisions. Linear-time, ReDoS-safe.
 */
export function normalizeReferralAlias(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
}

/**
 * Normalizes a voucher code consistently (NFKC, uppercase, safe ASCII only).
 */
export function normalizeVoucherCode(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

/**
 * Sanitizes href URLs against javascript:, vbscript:, data:, and protocol-relative // attacks.
 * Returns a safe URL or the fallback ("/katalog").
 */
export function sanitizeHref(
  raw: string | null | undefined,
  options: { allowRelative?: boolean; fallback?: string } = {},
): string {
  const allowRelative = options.allowRelative !== false;
  const fallback = options.fallback ?? "/katalog";
  if (!raw || typeof raw !== "string") return fallback;

  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;

  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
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

/**
 * Sanitizes image URLs (allows local `/...` paths or `https://` / local `http://127.0.0.1` / `localhost`).
 */
export function sanitizeImageUrl(
  raw: string | null | undefined,
  fallback = "/banners/hero-skincare.jpg",
): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return parsed.toString();
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost")
    ) {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Constant-time check for optional admin API bearer/header secret.
 * In production, WEBSITE_ADMIN_API_SECRET should be configured; if set, every write requires it.
 */
export function verifyOptionalAdminSecret(request: Request): {
  authorized: boolean;
  reason?: string;
} {
  const configuredSecret = process.env.WEBSITE_ADMIN_API_SECRET?.trim() ?? "";
  if (!configuredSecret) {
    // Allow local dev/UAT seamlessly when WEBSITE_ADMIN_API_SECRET is not set
    if (process.env.NODE_ENV === "production") {
      return {
        authorized: false,
        reason: "WEBSITE_ADMIN_API_SECRET wajib dikonfigurasi di mode produksi.",
      };
    }
    return { authorized: true };
  }

  const headerKey = request.headers.get("x-admin-secret")?.trim() ?? "";
  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const candidate = headerKey || bearer;

  if (!candidate || !timingSafeStringEqual(candidate, configuredSecret)) {
    return { authorized: false, reason: "Kredensial admin tidak valid." };
  }
  return { authorized: true };
}
