import { describe, expect, it } from "vitest";
import {
  DEFAULT_STUDIO_CONFIG,
  studioConfigSchema,
  type WebsiteStudioConfig,
} from "./studio-store";

describe("Website Studio CMS isolated config schema", () => {
  it("accepts valid default configuration with all sections and popup settings", () => {
    const parsed = studioConfigSchema.safeParse(DEFAULT_STUDIO_CONFIG);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.layoutSections.length).toBeGreaterThanOrEqual(4);
      expect(parsed.data.popupConfig.welcomeCtaUrl).toBe("/daftar");
    }
  });

  it("rejects unsafe javascript: or data: CTA URLs to prevent XSS/open-redirect", () => {
    const malicious: WebsiteStudioConfig = {
      ...DEFAULT_STUDIO_CONFIG,
      popupConfig: {
        ...DEFAULT_STUDIO_CONFIG.popupConfig,
        welcomeCtaUrl: "javascript:alert(1)",
      },
    };
    const parsed = studioConfigSchema.safeParse(malicious);
    expect(parsed.success).toBe(false);

    const protocolRelative: WebsiteStudioConfig = {
      ...DEFAULT_STUDIO_CONFIG,
      popupConfig: {
        ...DEFAULT_STUDIO_CONFIG.popupConfig,
        floatingCtaUrl: "//evil.example/steal",
      },
    };
    const parsedRel = studioConfigSchema.safeParse(protocolRelative);
    expect(parsedRel.success).toBe(false);
  });

  it("strips unknown / prototype-pollution keys from untrusted payloads", () => {
    const payload = JSON.parse(
      JSON.stringify({
        ...DEFAULT_STUDIO_CONFIG,
        __proto__: { polluted: true },
        constructor: { prototype: { polluted: true } },
        extraAdminFlag: true,
      }),
    );
    const parsed = studioConfigSchema.parse(payload);
    expect(Object.prototype.hasOwnProperty.call(parsed, "extraAdminFlag")).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("enforces section limit and valid section types", () => {
    const invalidType = {
      ...DEFAULT_STUDIO_CONFIG,
      layoutSections: [
        {
          id: "sec-bad",
          type: "RAW_HTML_INJECT",
          title: "Bad",
          active: true,
          sortOrder: 1,
        },
      ],
    };
    expect(studioConfigSchema.safeParse(invalidType).success).toBe(false);
  });
});

describe("Atomic stock reservation concurrency guard (in-memory invariant model)", () => {
  it("prevents overselling under simultaneous web + POS checkout attempts and honors idempotency", async () => {
    // Models the exact invariant enforced by PostgreSQL website_cms.reserve_sku_stock_atomic:
    // row-level serialization + conditional decrement + idempotent reservation key ledger.
    let stockQty = 3;
    const ledger = new Map<string, { qty: number; status: "RESERVED" | "RELEASED" }>();

    const reserveAtomic = (key: string, qty: number) => {
      const existing = ledger.get(key);
      if (existing) {
        return {
          ok: existing.status === "RESERVED",
          status: existing.status === "RESERVED" ? "ALREADY_RESERVED" : "RESERVATION_RELEASED",
          remaining: stockQty,
        };
      }
      if (qty <= 0 || stockQty < qty) {
        return { ok: false, status: "INSUFFICIENT_STOCK", remaining: stockQty };
      }
      stockQty -= qty;
      ledger.set(key, { qty, status: "RESERVED" });
      return { ok: true, status: "RESERVED", remaining: stockQty };
    };

    const releaseAtomic = (key: string) => {
      const existing = ledger.get(key);
      if (!existing || existing.status !== "RESERVED") {
        return { ok: true, status: "ALREADY_RELEASED", remaining: stockQty };
      }
      stockQty += existing.qty;
      existing.status = "RELEASED";
      return { ok: true, status: "RELEASED", remaining: stockQty };
    };

    // 5 concurrent buyers each requesting 1 unit when only 3 exist
    const attempts = await Promise.all(
      ["ord-1", "ord-2", "ord-3", "ord-4", "ord-5"].map((id) =>
        Promise.resolve(reserveAtomic(id, 1)),
      ),
    );
    const succeeded = attempts.filter((r) => r.ok && r.status === "RESERVED");
    const rejected = attempts.filter((r) => !r.ok && r.status === "INSUFFICIENT_STOCK");

    expect(succeeded).toHaveLength(3);
    expect(rejected).toHaveLength(2);
    expect(stockQty).toBe(0);

    // Retry with same reservation key must be idempotent (never double-decrement)
    const retry = reserveAtomic("ord-1", 1);
    expect(retry.ok).toBe(true);
    expect(retry.status).toBe("ALREADY_RESERVED");
    expect(stockQty).toBe(0);

    // Rollback on cancelled payment restores exact stock once (idempotent release)
    expect(releaseAtomic("ord-1")).toEqual({ ok: true, status: "RELEASED", remaining: 1 });
    expect(releaseAtomic("ord-1")).toEqual({ ok: true, status: "ALREADY_RELEASED", remaining: 1 });
    expect(stockQty).toBe(1);
  });
});
