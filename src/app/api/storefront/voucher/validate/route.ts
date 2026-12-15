import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, fetchStorefrontCatalog } from "@/lib/bos-client";
import { voucherValidateRequestSchema } from "@/lib/checkout-schema";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";

export async function POST(request: NextRequest) {
  const rl = await enforceRateLimit(request, "voucher_validate");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak percobaan validasi voucher." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 4096);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { code: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const parsed = voucherValidateRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        valid: false,
        code: "INVALID_VOUCHER_FORMAT",
        message: parsed.error.issues[0]?.message || "Format kode voucher tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const catalog = await fetchStorefrontCatalog();
    const matched = (catalog.promoVouchers ?? []).find(
      (v) => v.code.toUpperCase() === parsed.data.code,
    );

    if (!matched) {
      return NextResponse.json(
        {
          valid: false,
          code: "VOUCHER_NOT_FOUND",
          message: `Voucher "${parsed.data.code}" tidak ditemukan atau belum aktif.`,
        },
        { status: 200 },
      );
    }

    if (parsed.data.subtotal < matched.minSpendRp) {
      return NextResponse.json(
        {
          valid: false,
          code: "MIN_SPEND_NOT_MET",
          minSpendRp: matched.minSpendRp,
          remainingRp: matched.minSpendRp - parsed.data.subtotal,
          message: `Minimal belanja Rp ${matched.minSpendRp.toLocaleString("id-ID")} untuk memakai ${matched.code}.`,
        },
        { status: 200 },
      );
    }

    return NextResponse.json(
      {
        valid: true,
        voucher: {
          code: matched.code,
          name: matched.name,
          type: matched.type,
          minSpendRp: matched.minSpendRp,
          maxSubsidyCapRp: matched.maxSubsidyCapRp,
          discountValue: matched.discountValue,
        },
      },
      { status: 200 },
    );
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json({ valid: false, code: err.code, message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { valid: false, code: "UNREACHABLE", message: "Gagal memvalidasi voucher ke Netti BOS." },
      { status: 503 },
    );
  }
}
