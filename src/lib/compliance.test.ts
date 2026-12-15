import { describe, expect, it, vi } from "vitest";
import {
  CONSENT_POLICY_VERSION,
  DEFAULT_CONSENT_PREFERENCES,
  hasConsent,
  parseStoredConsent,
} from "./consent-gate";
import {
  accountRegistrationRequestSchema,
  createOrderRequestSchema,
  marketingUnsubscribeRequestSchema,
} from "./checkout-schema";
import { computeRemainingTime } from "./countdown";

describe("consent-gate.ts — Cookie & Tracking Opt-In Gate", () => {
  it("keeps essential always true and non-essential categories false by default", () => {
    expect(DEFAULT_CONSENT_PREFERENCES.essential).toBe(true);
    expect(DEFAULT_CONSENT_PREFERENCES.analytics).toBe(false);
    expect(DEFAULT_CONSENT_PREFERENCES.marketing).toBe(false);
    expect(DEFAULT_CONSENT_PREFERENCES.decided).toBe(false);
    expect(hasConsent("essential", DEFAULT_CONSENT_PREFERENCES)).toBe(true);
    expect(hasConsent("analytics", DEFAULT_CONSENT_PREFERENCES)).toBe(false);
    expect(hasConsent("marketing", DEFAULT_CONSENT_PREFERENCES)).toBe(false);
  });

  it("blocks analytics/marketing if stored policyVersion is outdated or JSON contains prototype pollution", () => {
    const outdated = parseStoredConsent(
      JSON.stringify({
        essential: true,
        analytics: true,
        marketing: true,
        decided: true,
        updatedAt: "2026-01-01T00:00:00.000Z",
        policyVersion: "old-v0",
      }),
    );
    expect(outdated.decided).toBe(false);
    expect(outdated.analytics).toBe(false);
    expect(outdated.marketing).toBe(false);

    const polluted = parseStoredConsent(
      '{"__proto__":{"polluted":true},"analytics":true,"decided":true,"updatedAt":"2026-12-14T10:00:00.000Z","policyVersion":"2026-12-v1"}',
    );
    expect(polluted.decided).toBe(false);
    expect(polluted.analytics).toBe(false);
  });

  it("accepts valid opt-in preferences matching current policyVersion", () => {
    const valid = parseStoredConsent(
      JSON.stringify({
        essential: true,
        analytics: true,
        marketing: false,
        decided: true,
        updatedAt: "2026-12-14T12:00:00.000Z",
        policyVersion: CONSENT_POLICY_VERSION,
      }),
    );
    expect(valid.decided).toBe(true);
    expect(hasConsent("essential", valid)).toBe(true);
    expect(hasConsent("analytics", valid)).toBe(true);
    expect(hasConsent("marketing", valid)).toBe(false);
  });
});

describe("PromoCountdown — DB-bound endDate verification", () => {
  it("computes remaining time deterministically from DB endDate without resetting", () => {
    const endIso = "2026-12-20T12:00:00.000Z";
    const nowMs = Date.parse("2026-12-18T10:30:15.000Z");
    const res = computeRemainingTime(endIso, nowMs);
    expect(res).toEqual({
      expired: false,
      days: 2,
      hours: 1,
      minutes: 29,
      seconds: 45,
    });
  });

  it("marks promo as expired once now passes endDate and returns null on invalid dates", () => {
    const expired = computeRemainingTime(
      "2026-12-10T00:00:00.000Z",
      Date.parse("2026-12-14T00:00:00.000Z"),
    );
    expect(expired?.expired).toBe(true);
    expect(computeRemainingTime("not-a-date", Date.now())).toBeNull();
    vi.restoreAllMocks();
  });
});

describe("Legal Acceptance & Unsubscribe Zod Schemas", () => {
  const baseOrder = {
    requestId: "11111111-2222-4333-8444-555555555555",
    customer: {
      name: "Bunda Sari",
      whatsapp: "081234567890",
      address: "Jl. Melati No. 12",
      city: "Jakarta",
      postalCode: "12345",
    },
    shipping: {
      method: "PICKUP" as const,
      courierCode: "STORE_PICKUP",
      serviceName: "Ambil di Toko",
      cost: 0,
    },
    items: [{ skuCode: "MOELL-100", qty: 1 }],
  };

  it("rejects checkout without mandatory terms & privacy acceptance", () => {
    const missing = createOrderRequestSchema.safeParse(baseOrder);
    expect(missing.success).toBe(false);

    const unchecked = createOrderRequestSchema.safeParse({
      ...baseOrder,
      legalConsent: {
        termsAccepted: false,
        privacyAccepted: true,
        marketingOptIn: false,
      },
    });
    expect(unchecked.success).toBe(false);
  });

  it("accepts checkout when terms & privacy are explicitly true and marketing is optional", () => {
    const ok = createOrderRequestSchema.safeParse({
      ...baseOrder,
      legalConsent: {
        termsAccepted: true,
        privacyAccepted: true,
        marketingOptIn: false,
        policyVersion: "2026-12-v1",
      },
    });
    expect(ok.success).toBe(true);
  });

  it("validates account registration and marketing unsubscribe payloads strictly", () => {
    const regOk = accountRegistrationRequestSchema.safeParse({
      action: "REGISTER",
      name: "Bunda Nadia",
      whatsapp: "081234567890",
      email: "nadia@example.com",
      termsAccepted: true,
      privacyAccepted: true,
      marketingOptIn: false,
    });
    expect(regOk.success).toBe(true);

    const regMissingTerms = accountRegistrationRequestSchema.safeParse({
      action: "REGISTER",
      name: "Bunda Nadia",
      whatsapp: "081234567890",
      termsAccepted: false,
      privacyAccepted: true,
    });
    expect(regMissingTerms.success).toBe(false);

    const unsubWa = marketingUnsubscribeRequestSchema.safeParse({
      action: "UNSUBSCRIBE",
      contact: "081234567890",
    });
    expect(unsubWa.success).toBe(true);

    const unsubEmail = marketingUnsubscribeRequestSchema.safeParse({
      action: "UNSUBSCRIBE",
      contact: "bunda@example.com",
    });
    expect(unsubEmail.success).toBe(true);

    const unsubBad = marketingUnsubscribeRequestSchema.safeParse({
      action: "UNSUBSCRIBE",
      contact: "invalid-contact",
    });
    expect(unsubBad.success).toBe(false);
  });
});
