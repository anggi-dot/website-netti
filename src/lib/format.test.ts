import { describe, expect, it } from "vitest";
import { z } from "zod";
import { formatIdr, formatWeight, getStockBadge } from "./format";

const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2),
  whatsapp: z.string().trim().min(9),
});

describe("website_netti storefront utilities", () => {
  it("formats IDR amounts cleanly", () => {
    expect(formatIdr(25000)).toContain("25.000");
  });

  it("formats product weights in grams or kg", () => {
    expect(formatWeight(250)).toContain("250");
    expect(formatWeight(1500)).toContain("1");
  });

  it("returns verified stock badge state", () => {
    expect(getStockBadge("AVAILABLE", 10).tone).toBe("ok");
    expect(getStockBadge("OUT_OF_STOCK", 0).tone).toBe("out");
  });

  it("validates checkout customer payload with Zod", () => {
    expect(checkoutCustomerSchema.safeParse({ name: "Bunda Netti", whatsapp: "08123456789" }).success).toBe(true);
    expect(checkoutCustomerSchema.safeParse({ name: "A", whatsapp: "123" }).success).toBe(false);
  });
});
