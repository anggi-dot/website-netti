import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, fetchShippingQuote } from "@/lib/bos-client";
import { shippingQuoteRequestSchema } from "@/lib/checkout-schema";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";
import { getPickupServiceLabel } from "@/lib/legal-config";

export async function POST(request: NextRequest) {
  const rl = await enforceRateLimit(request, "shipping_quote");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak permintaan cek ongkir. Tunggu sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { code: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const parsed = shippingQuoteRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message || "Parameter cek ongkir tidak valid.",
      },
      { status: 400 },
    );
  }

  const cleanReq = parsed.data;

  if (cleanReq.method === "PICKUP") {
    return NextResponse.json(
      {
        options: [
          {
            method: "PICKUP",
            courierCode: "STORE_PICKUP",
            serviceName: getPickupServiceLabel(),
            cost: 0,
            estimatedDays: "Siap diambil setelah konfirmasi POS",
          },
        ],
      },
      { status: 200 },
    );
  }

  try {
    const data = await fetchShippingQuote(cleanReq);
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { code: "UNREACHABLE", message: "Gagal menghitung ongkos kirim dari BOS." },
      { status: 503 },
    );
  }
}
