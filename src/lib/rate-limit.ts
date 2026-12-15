import crypto from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitBucket =
  | "checkout"
  | "order_track"
  | "shipping_quote"
  | "voucher_validate"
  | "referral_track"
  | "legal_register"
  | "marketing_unsubscribe"
  | "admin_auth"
  | "admin_write"
  | "payment_simulate";

interface BucketPolicy {
  maxRequests: number;
  windowSeconds: number;
}

const BUCKET_POLICIES: Record<RateLimitBucket, BucketPolicy> = {
  checkout: { maxRequests: 10, windowSeconds: 60 },
  order_track: { maxRequests: 15, windowSeconds: 60 },
  shipping_quote: { maxRequests: 30, windowSeconds: 60 },
  voucher_validate: { maxRequests: 20, windowSeconds: 60 },
  referral_track: { maxRequests: 25, windowSeconds: 60 },
  legal_register: { maxRequests: 10, windowSeconds: 60 },
  marketing_unsubscribe: { maxRequests: 10, windowSeconds: 60 },
  admin_auth: { maxRequests: 8, windowSeconds: 60 },
  admin_write: { maxRequests: 30, windowSeconds: 60 },
  payment_simulate: { maxRequests: 10, windowSeconds: 60 },
};

const IPV4_OR_IPV6_SIMPLE = /^[0-9a-fA-F:.]{3,45}$/;

/**
 * Extracts a proxy-safe client identity key for rate limiting.
 * NEVER blindly trusts the leftmost spoofable X-Forwarded-For value:
 * - Only reads forwarded headers when TRUST_PROXY_HEADERS=true (or Vercel/Cloudflare platform header).
 * - When parsing X-Forwarded-For with TRUSTED_PROXY_HOPS (default 1), selects the rightmost
 *   untrusted hop (`hops` from the right) rather than the client-controlled leftmost entry.
 * - Falls back to a hashed UA + Accept-Language fingerprint for local dev so limits still apply.
 */
export function getSafeClientIdentity(request: Request): string {
  const trustProxy = process.env.TRUST_PROXY_HEADERS?.trim().toLowerCase() === "true";
  const hopsRaw = Number(process.env.TRUSTED_PROXY_HOPS ?? "1");
  const trustedHops = Number.isInteger(hopsRaw) && hopsRaw >= 1 && hopsRaw <= 5 ? hopsRaw : 1;

  let ip = "";

  // Platform-injected single-value headers set by edge proxies
  if (trustProxy) {
    const cfIp = request.headers.get("cf-connecting-ip")?.trim() ?? "";
    const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",").pop()?.trim() ?? "";
    const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
    const xff = request.headers.get("x-forwarded-for") ?? "";

    if (cfIp && IPV4_OR_IPV6_SIMPLE.test(cfIp)) {
      ip = cfIp;
    } else if (vercelIp && IPV4_OR_IPV6_SIMPLE.test(vercelIp)) {
      ip = vercelIp;
    } else if (xff) {
      const parts = xff
        .split(",")
        .map((p) => p.trim())
        .filter((p) => IPV4_OR_IPV6_SIMPLE.test(p));
      if (parts.length > 0) {
        const idx = Math.max(0, parts.length - trustedHops);
        ip = parts[idx] ?? "";
      }
    } else if (realIp && IPV4_OR_IPV6_SIMPLE.test(realIp)) {
      ip = realIp;
    }
  }

  const ua = (request.headers.get("user-agent") ?? "").slice(0, 120);
  const lang = (request.headers.get("accept-language") ?? "").slice(0, 40);
  const fp = crypto
    .createHash("sha256")
    .update(`${ua}|${lang}`, "utf8")
    .digest("hex")
    .slice(0, 12);

  return ip ? `ip:${ip}:${fp}` : `local:${fp}`;
}

interface MemoryEntry {
  timestamps: number[];
}

const MAX_MEMORY_KEYS = 5000;
const memoryStore = new Map<string, MemoryEntry>();
let upstashClientCache: Map<RateLimitBucket, Ratelimit> | null = null;

function getUpstashLimiter(bucket: RateLimitBucket): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  if (!upstashClientCache) {
    const redis = new Redis({ url, token });
    upstashClientCache = new Map();
    for (const [key, policy] of Object.entries(BUCKET_POLICIES) as Array<
      [RateLimitBucket, BucketPolicy]
    >) {
      upstashClientCache.set(
        key,
        new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(policy.maxRequests, `${policy.windowSeconds} s`),
          prefix: `netti:rl:${key}`,
          analytics: false,
        }),
      );
    }
  }
  return upstashClientCache.get(bucket) ?? null;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetMs: number;
  backend: "upstash" | "memory";
}

function checkMemoryRateLimit(key: string, policy: BucketPolicy): RateLimitResult {
  const now = Date.now();
  const windowMs = policy.windowSeconds * 1000;
  const cutoff = now - windowMs;

  // Bounded sweep to prevent unbounded memory growth under distributed flood
  if (memoryStore.size >= MAX_MEMORY_KEYS) {
    for (const [k, entry] of memoryStore) {
      if (entry.timestamps.length === 0 || entry.timestamps[entry.timestamps.length - 1] <= cutoff) {
        memoryStore.delete(k);
      }
      if (memoryStore.size < MAX_MEMORY_KEYS * 0.8) break;
    }
  }

  const entry = memoryStore.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((t) => t > cutoff);

  if (recent.length >= policy.maxRequests) {
    const oldest = recent[0] ?? now;
    memoryStore.set(key, { timestamps: recent });
    return {
      allowed: false,
      limit: policy.maxRequests,
      remaining: 0,
      resetMs: Math.max(1000, oldest + windowMs - now),
      backend: "memory",
    };
  }

  recent.push(now);
  memoryStore.set(key, { timestamps: recent });
  return {
    allowed: true,
    limit: policy.maxRequests,
    remaining: Math.max(0, policy.maxRequests - recent.length),
    resetMs: windowMs,
    backend: "memory",
  };
}

export async function enforceRateLimit(
  request: Request,
  bucket: RateLimitBucket,
): Promise<RateLimitResult> {
  const policy = BUCKET_POLICIES[bucket];
  const identity = getSafeClientIdentity(request);
  const compositeKey = `${bucket}:${identity}`;

  const upstash = getUpstashLimiter(bucket);
  if (upstash) {
    try {
      const res = await upstash.limit(identity);
      return {
        allowed: res.success,
        limit: res.limit,
        remaining: res.remaining,
        resetMs: Math.max(1000, res.reset - Date.now()),
        backend: "upstash",
      };
    } catch {
      // Fail over cleanly to bounded memory limiter if Upstash network blips
    }
  }

  return checkMemoryRateLimit(compositeKey, policy);
}

export function resetMemoryRateLimiterForTests(): void {
  memoryStore.clear();
}
