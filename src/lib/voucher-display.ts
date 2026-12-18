export type VoucherDisplayType = "FREE_SHIPPING" | "VOUCHER_PCT" | "VOUCHER_RP";

export interface VoucherDisplayData {
  code: string;
  name: string;
  type: VoucherDisplayType;
  minSpendRp: number;
  maxSubsidyCapRp: number;
  discountValue: number;
}

/**
 * Display-only estimate derived from voucher data returned by the BOS validation
 * endpoint. Netti BOS still computes the authoritative discount when the order
 * is created; clients never send a discount amount.
 */
export function estimateVoucherDiscount(
  voucher: VoucherDisplayData,
  subtotal: number,
  shippingCost: number,
): number {
  const safeSubtotal = Number.isFinite(subtotal) ? Math.max(0, subtotal) : 0;
  const safeShipping = Number.isFinite(shippingCost) ? Math.max(0, shippingCost) : 0;

  if (safeSubtotal <= 0) return 0;
  if (voucher.minSpendRp > 0 && safeSubtotal < voucher.minSpendRp) return 0;

  const cap =
    voucher.maxSubsidyCapRp > 0 ? voucher.maxSubsidyCapRp : Number.POSITIVE_INFINITY;

  switch (voucher.type) {
    case "FREE_SHIPPING":
      return Math.max(0, Math.min(safeShipping, cap));
    case "VOUCHER_RP":
      return Math.max(0, Math.min(safeSubtotal, voucher.discountValue, cap));
    case "VOUCHER_PCT": {
      const percent = Math.max(0, voucher.discountValue);
      const discount = Math.round((safeSubtotal * percent) / 100);
      return Math.max(0, Math.min(safeSubtotal, discount, cap));
    }
    default:
      return 0;
  }
}
