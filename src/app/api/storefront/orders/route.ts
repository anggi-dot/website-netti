import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, createStorefrontOrder } from "@/lib/bos-client";
import { createOrderRequestSchema } from "@/lib/checkout-schema";
import { captureServerError } from "@/lib/error-tracker";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";
import { buildPickupOrderAddress } from "@/lib/legal-config";

export async function POST(request: NextRequest) {
  const rl = await enforceRateLimit(request, "checkout");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak percobaan checkout. Coba lagi sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 32_768);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { code: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const parsed = createOrderRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: firstIssue?.message || "Data pesanan tidak valid.",
      },
      { status: 400 },
    );
  }

  const cleanOrder = parsed.data;

  try {
    // Construct an explicit allow-listed payload (never forward unknown client fields)
    const data = await createStorefrontOrder({
      requestId: cleanOrder.requestId,
      customer: {
        name: cleanOrder.customer.name,
        whatsapp: cleanOrder.customer.whatsapp,
        address:
          cleanOrder.shipping.method === "PICKUP"
            ? buildPickupOrderAddress()
            : cleanOrder.customer.address,
        city: cleanOrder.customer.city,
        postalCode: cleanOrder.customer.postalCode,
        notes: cleanOrder.customer.notes,
      },
      shipping: {
        method: cleanOrder.shipping.method,
        courierCode: cleanOrder.shipping.courierCode,
        serviceName: cleanOrder.shipping.serviceName,
        cost: cleanOrder.shipping.method === "PICKUP" ? 0 : cleanOrder.shipping.cost,
        destinationLatitude: cleanOrder.shipping.destinationLatitude,
        destinationLongitude: cleanOrder.shipping.destinationLongitude,
      },
      voucherCode: cleanOrder.voucherCode,
      referralAlias: cleanOrder.referralAlias,
      legalConsent: {
        termsAccepted: true,
        privacyAccepted: true,
        marketingOptIn: cleanOrder.legalConsent.marketingOptIn,
        policyVersion: cleanOrder.legalConsent.policyVersion,
      },
      items: cleanOrder.items.map((item) => ({
        skuCode: item.skuCode,
        qty: item.qty,
      })),
    });

    const sandboxMode =
      process.env.NODE_ENV !== "production" &&
      process.env.MIDTRANS_MODE?.trim().toLowerCase() === "sandbox";

    return NextResponse.json(
      {
        ...data,
        referralAlias: cleanOrder.referralAlias ?? null,
        sandboxMode,
      },
      { status: 201 },
    );
  } catch (err) {
    // Fail-closed: never fabricate a local order if BOS fails.
    if (err instanceof BosConnectorError) {
      captureServerError({
        area: "api_storefront_orders",
        code: err.code,
        error: err,
        level: err.status >= 500 ? "error" : "warn",
        meta: { status: err.status, requestId: cleanOrder.requestId, itemCount: cleanOrder.items.length },
      });
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: err.status },
      );
    }
    const logged = captureServerError({
      area: "api_storefront_orders",
      code: "UNREACHABLE",
      error: err,
      meta: { requestId: cleanOrder.requestId },
    });
    return NextResponse.json(
      {
        code: "UNREACHABLE",
        errorId: logged.errorId,
        message: "Pesanan tidak dapat diproses karena koneksi POS sedang terganggu.",
      },
      { status: 503 },
    );
  }
}
