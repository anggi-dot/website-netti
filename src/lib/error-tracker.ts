import crypto from "node:crypto";

const SENSITIVE_KEY_PATTERN =
  /secret|password|passwd|token|cookie|authorization|apikey|api_key|signature|whatsapp|phone|telp|email|address|alamat|card|cvv/i;

export interface StructuredErrorEntry {
  errorId: string;
  timestamp: string;
  level: "error" | "warn";
  service: "netti.id";
  area: string;
  code: string;
  message: string;
  meta: Record<string, unknown>;
}

/**
 * Recursively redacts secrets, credentials, and PII before logging or shipping to an external error tracker.
 */
export function redactSensitiveMeta(
  input: unknown,
  depth = 0,
): unknown {
  if (depth > 4) return "[TRUNCATED]";
  if (input === null || input === undefined) return input;
  if (typeof input === "string") {
    return input.length > 320 ? `${input.slice(0, 320)}...` : input;
  }
  if (typeof input === "number" || typeof input === "boolean") {
    return input;
  }
  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => redactSensitiveMeta(item, depth + 1));
  }
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactSensitiveMeta(val, depth + 1);
      }
    }
    return out;
  }
  return String(input);
}

/**
 * Centralized structured error tracker for API routes, webhooks, Sharp uploads, and error boundaries.
 * - Never leaks secrets/PII.
 * - Optionally forwards to ERROR_TRACKING_WEBHOOK_URL non-blockingly (2s timeout).
 */
export function captureServerError(params: {
  area: string;
  code?: string;
  error: unknown;
  level?: "error" | "warn";
  meta?: Record<string, unknown>;
}): StructuredErrorEntry {
  const errorId = `err-${crypto.randomBytes(6).toString("hex")}`;
  const rawMessage =
    params.error instanceof Error
      ? params.error.message
      : typeof params.error === "string"
        ? params.error
        : "Unexpected server error";

  const entry: StructuredErrorEntry = {
    errorId,
    timestamp: new Date().toISOString(),
    level: params.level ?? "error",
    service: "netti.id",
    area: params.area,
    code: params.code ?? "INTERNAL_ERROR",
    message: rawMessage.slice(0, 320),
    meta: (redactSensitiveMeta(params.meta ?? {}) as Record<string, unknown>) || {},
  };

  if (entry.level === "warn") {
    console.warn(JSON.stringify(entry));
  } else {
    console.error(JSON.stringify(entry));
  }

  // Optional non-blocking forward to external error tracker webhook (Sentry relay / Slack / Datadog)
  const webhookUrl = process.env.ERROR_TRACKING_WEBHOOK_URL?.trim();
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2000);
    void fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
      signal: ctrl.signal,
    })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  }

  return entry;
}
