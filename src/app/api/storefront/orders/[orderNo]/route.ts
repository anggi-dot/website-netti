import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, fetchOrderTracking } from "@/lib/bos-client";
import { SAFE_ORDER_NO_REGEX } from "@/lib/checkout-schema";
import { enforceRateLimit } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ orderNo: string }> },
) {
  const rl = await enforceRateLimit(request, "order_track");
  if (!rl.allowed) {
    return NextResponse.json(
      {
        code: "RATE_LIMITED",
        message: "Terlalu banyak permintaan pelacakan pesanan. Coba lagi sebentar.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  const { orderNo } = await context.params;
  const cleanOrderNo = (orderNo ?? "").trim();
  const phoneLast4 = request.nextUrl.searchParams.get("phoneLast4")?.trim() ?? "";

  if (!SAFE_ORDER_NO_REGEX.test(cleanOrderNo) || !/^\d{4}$/.test(phoneLast4)) {
    return NextResponse.json(
      {
        code: "INVALID_VERIFICATION",
        message: "Masukkan nomor pesanan valid dan 4 digit terakhir nomor WhatsApp pemesan.",
      },
      { status: 400 },
    );
  }

  try {
    const data = await fetchOrderTracking(cleanOrderNo, phoneLast4);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { code: "UNREACHABLE", message: "Gagal melacak status pesanan saat ini." },
      { status: 503 },
    );
  }
}
