import { describe, expect, it } from "vitest";
import { estimateVoucherDiscount, type VoucherDisplayData } from "./voucher-display";

function voucher(overrides: Partial<VoucherDisplayData> = {}): VoucherDisplayData {
  return {
    code: "PROMO-BEBAS",
    name: "Promo uji",
    type: "VOUCHER_RP",
    minSpendRp: 100_000,
    maxSubsidyCapRp: 0,
    discountValue: 15_000,
    ...overrides,
  };
}

describe("Checkout voucher estimate from BOS voucher data", () => {
  it("computes free-shipping subsidy from the validated voucher, capped by its BOS cap", () => {
    const v = voucher({
      code: "SUBSIDI-ONGKIR",
      type: "FREE_SHIPPING",
      minSpendRp: 150_000,
      maxSubsidyCapRp: 10_000,
      discountValue: 0,
    });

    expect(estimateVoucherDiscount(v, 150_000, 12_000)).toBe(10_000);
    expect(estimateVoucherDiscount(v, 150_000, 7_500)).toBe(7_500);
    expect(estimateVoucherDiscount(v, 149_999, 12_000)).toBe(0);
  });

  it("computes fixed-amount and percentage vouchers from BOS values, not hardcoded codes", () => {
    expect(estimateVoucherDiscount(voucher({ code: "BEBAS-RP" }), 100_000, 0)).toBe(15_000);
    expect(
      estimateVoucherDiscount(
        voucher({ code: "BEBAS-PCT", type: "VOUCHER_PCT", discountValue: 10, maxSubsidyCapRp: 24_000 }),
        300_000,
        0,
      ),
    ).toBe(24_000);
    expect(
      estimateVoucherDiscount(
        voucher({ code: "BEBAS-PCT", type: "VOUCHER_PCT", discountValue: 10, maxSubsidyCapRp: 40_000 }),
        100_000,
        0,
      ),
    ).toBe(10_000);
  });

  it("returns zero when the subtotal is below the BOS minSpendRp", () => {
    expect(estimateVoucherDiscount(voucher(), 99_999, 0)).toBe(0);
  });
});
