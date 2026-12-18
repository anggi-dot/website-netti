import crypto from "node:crypto";
import { describe, expect, it, beforeEach } from "vitest";
import {
  generateSecureId,
  generateSecureToken,
  hasPrototypePollutionKey,
  normalizeReferralAlias,
  normalizeVoucherCode,
  sanitizeHref,
  sanitizeImageUrl,
  timingSafeStringEqual,
  verifyHmacRequestSignature,
  verifyMidtransWebhookSignature,
} from "./security";
import {
  createOrderRequestSchema,
  SAFE_WA_REGEX,
  SAFE_VOUCHER_REGEX,
  SAFE_REFERRAL_REGEX,
} from "./checkout-schema";
import { websiteBannerFormSchema } from "./banner-schema";
import {
  enforceRateLimit,
  getSafeClientIdentity,
  resetMemoryRateLimiterForTests,
} from "./rate-limit";

describe("Security Hardening — netti.id", () => {
  beforeEach(() => {
    resetMemoryRateLimiterForTests();
    delete process.env.TRUST_PROXY_HEADERS;
    delete process.env.TRUSTED_PROXY_HOPS;
  });

  it("blocks prototype pollution keys recursively", () => {
    const evil = JSON.parse('{"customer":{"__proto__":{"isAdmin":true}}}');
    expect(hasPrototypePollutionKey(evil)).toBe(true);
    expect(hasPrototypePollutionKey({ a: { constructor: { x: 1 } } })).toBe(true);
    expect(hasPrototypePollutionKey({ customer: { name: "Bunda" }, items: [{ skuCode: "ML-BLT080", qty: 1 }] })).toBe(false);
  });

  it("rejects client-supplied price, discount, total, points, or commission in checkout schema", () => {
    const tampered = {
      requestId: "12345678-abcd-ef01",
      customer: { name: "Bunda Rina", whatsapp: "081234567890", address: "Jl. Mawar No. 12" },
      shipping: { method: "REGULAR", courierCode: "jne", serviceName: "JNE REG", cost: 12000 },
      items: [{ skuCode: "ML-BLT080", qty: 2, price: 100 }], // tampered price!
      totalAmount: 200, // tampered total!
    };
    const res = createOrderRequestSchema.safeParse(tampered);
    expect(res.success).toBe(false);
  });

  it("accepts clean checkout payload and enforces Rp 0 on PICKUP", () => {
    const valid = {
      requestId: "12345678-abcd-ef01",
      customer: { name: "Bunda Rina", whatsapp: "+62 812-3456-7890", address: "" },
      shipping: { method: "PICKUP", courierCode: "STORE_PICKUP", serviceName: "Ambil di Toko", cost: 0 },
      voucherCode: "gratisongkir",
      referralAlias: "Ｂｕｎｄａ_Ｒｉｎａ",
      legalConsent: { termsAccepted: true, privacyAccepted: true, marketingOptIn: false },
      items: [{ skuCode: "ML-BLT080", qty: 2 }],
    };
    const res = createOrderRequestSchema.safeParse(valid);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.voucherCode).toBe("GRATISONGKIR");
      expect(res.data.referralAlias).toBe("bunda_rina");
      expect(res.data.customer.whatsapp).toBe("+6281234567890");
    }

    const badPickup = { ...valid, shipping: { ...valid.shipping, cost: 5000 } };
    expect(createOrderRequestSchema.safeParse(badPickup).success).toBe(false);
  });

  it("blocks javascript:, vbscript:, data:, and protocol-relative // URLs", () => {
    expect(sanitizeHref("javascript:alert(1)")).toBe("/katalog");
    expect(sanitizeHref("vbscript:msgbox(1)")).toBe("/katalog");
    expect(sanitizeHref("data:text/html,<script>alert(1)</script>")).toBe("/katalog");
    expect(sanitizeHref("//evil.example/phish")).toBe("/katalog");
    expect(sanitizeHref("/katalog?brand=Moell")).toBe("/katalog?brand=Moell");
    expect(sanitizeHref("https://netti.id/promo")).toBe("https://netti.id/promo");
    expect(sanitizeImageUrl("javascript:alert(1)")).toBe("/banners/hero-skincare.webp");

    const xssBanner = websiteBannerFormSchema.safeParse({
      title: "Promo",
      subtitle: "",
      ctaLabel: "Klik",
      position: "HERO_SLIDER",
      imageUrlDesktop: "/banners/hero-skincare.webp",
      imageUrlMobile: "/banners/hero-skincare.webp",
      linkUrl: "javascript:alert(document.cookie)",
      linkType: "EXTERNAL",
      isActive: true,
      sortOrder: 1,
      startDate: "",
      endDate: "",
    });
    expect(xssBanner.success).toBe(false);
  });

  it("normalizes Unicode confusables and executes regexes in linear time (ReDoS-safe)", () => {
    expect(normalizeReferralAlias("  Ｂｕｎｄａ_０１!@# ")).toBe("bunda_01");
    expect(normalizeVoucherCode("  ｇｒａｔｉｓ_１０ ")).toBe("GRATIS_10");

    const longAttack = "0".repeat(20_000) + "!";
    const t0 = performance.now();
    expect(SAFE_WA_REGEX.test(longAttack)).toBe(false);
    expect(SAFE_VOUCHER_REGEX.test(longAttack)).toBe(false);
    expect(SAFE_REFERRAL_REGEX.test(longAttack)).toBe(false);
    expect(performance.now() - t0).toBeLessThan(25);
  });

  it("verifies Midtrans & HMAC signatures in constant time and uses CSPRNG tokens", () => {
    expect(timingSafeStringEqual("secret-abc", "secret-abc")).toBe(true);
    expect(timingSafeStringEqual("secret-abc", "secret-xyz")).toBe(false);
    expect(timingSafeStringEqual("short", "much-longer-secret")).toBe(false);

    const serverKey = "SB-Mid-test-key";
    const orderId = "WEB-20261214-001";
    const statusCode = "200";
    const grossAmount = "150000.00";
    const sig = crypto
      .createHash("sha512")
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`, "utf8")
      .digest("hex");

    expect(
      verifyMidtransWebhookSignature({
        orderId,
        statusCode,
        grossAmount,
        serverKey,
        receivedSignature: sig,
      }),
    ).toBe(true);
    expect(
      verifyMidtransWebhookSignature({
        orderId,
        statusCode,
        grossAmount,
        serverKey,
        receivedSignature: `${sig.slice(0, -1)}0`,
      }),
    ).toBe(false);

    const ts = String(Math.floor(Date.now() / 1000));
    const rawBody = '{"ok":true}';
    const hmac = crypto.createHmac("sha256", "my-hmac-secret").update(`${ts}.${rawBody}`).digest("hex");
    expect(
      verifyHmacRequestSignature({
        secret: "my-hmac-secret",
        timestamp: ts,
        rawBody,
        receivedSignature: hmac,
      }),
    ).toBe(true);

    const t1 = generateSecureToken(24);
    const t2 = generateSecureToken(24);
    expect(t1).toHaveLength(48);
    expect(t1).not.toBe(t2);
    expect(generateSecureId()).toMatch(/^[0-9a-f-]{36}$/i);
  });

  it("ignores spoofed X-Forwarded-For unless trusted proxy is enabled and enforces sliding rate limits", async () => {
    const spoofedReq = new Request("http://127.0.0.1:3001/api/storefront/orders", {
      headers: {
        "x-forwarded-for": "1.2.3.4, 5.6.7.8",
        "user-agent": "VitestClient/1.0",
      },
    });
    // Without TRUST_PROXY_HEADERS=true, forwarded IP is NOT trusted
    expect(getSafeClientIdentity(spoofedReq).startsWith("local:")).toBe(true);

    // With TRUST_PROXY_HEADERS=true & 1 trusted hop, rightmost entry (5.6.7.8) is used, NOT spoofable leftmost (1.2.3.4)
    process.env.TRUST_PROXY_HEADERS = "true";
    process.env.TRUSTED_PROXY_HOPS = "1";
    expect(getSafeClientIdentity(spoofedReq).startsWith("ip:5.6.7.8:")).toBe(true);

    // Checkout bucket allows 10 req/60s, 11th must be blocked
    for (let i = 0; i < 10; i++) {
      const r = await enforceRateLimit(spoofedReq, "checkout");
      expect(r.allowed).toBe(true);
    }
    const blocked = await enforceRateLimit(spoofedReq, "checkout");
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});
