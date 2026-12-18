import { describe, expect, it } from "vitest";
import {
  buildReferralLink,
  isValidReferralAlias,
  sanitizeReferralAlias,
  sanitizeReferralQueryParam,
} from "./referral-links";

describe("Referral alias sanitization and link generation", () => {
  it("normalizes a valid alias and builds the canonical https://netti.id/?ref= link", () => {
    expect(sanitizeReferralAlias("  Ｂｕｎｄａ_Ｒｉｎａ  ")).toBe("bunda_rina");
    expect(buildReferralLink("Bunda_Rina")).toBe("https://netti.id/?ref=bunda_rina");
    expect(buildReferralLink("mitra-01")).toBe("https://netti.id/?ref=mitra-01");
  });

  it("rejects too-short, too-long, and invalid aliases", () => {
    expect(buildReferralLink("ab")).toBeNull();
    expect(buildReferralLink("a".repeat(33))).toBeNull();
    expect(isValidReferralAlias("bunda rina")).toBe(false);
    expect(isValidReferralAlias("bunda.rina")).toBe(false);
    expect(isValidReferralAlias("bunda/rina")).toBe(false);
    expect(isValidReferralAlias("bunda_rina")).toBe(true);
  });

  it("removes XSS/HTML characters so the generated alias never contains markup", () => {
    const sanitized = sanitizeReferralAlias('<script>alert("x")</script>');
    expect(sanitized).toMatch(/^[a-z0-9_-]+$/);
    expect(sanitized).not.toContain("<");
    expect(sanitized).not.toContain(">");
    expect(sanitized).not.toContain('"');
    expect(sanitizeReferralAlias("javascript:alert(1)")).toBe("javascriptalert1");
    expect(sanitizeReferralQueryParam("../evil")).toBe("evil");
    expect(sanitizeReferralQueryParam("<img src=x onerror=alert(1)>")).not.toContain("<");
  });

  it("returns an empty query alias for invalid values", () => {
    expect(sanitizeReferralQueryParam("ab")).toBe("");
    expect(sanitizeReferralQueryParam("   ")).toBe("");
    expect(sanitizeReferralQueryParam(null)).toBe("");
    expect(buildReferralLink(null)).toBeNull();
  });
});
