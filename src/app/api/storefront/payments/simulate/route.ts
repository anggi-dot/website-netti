import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { simulatePaymentRequestSchema } from "@/lib/checkout-schema";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  generateSecureId,
  parseSafeJsonBody,
  verifyMidtransWebhookSignature,
} from "@/lib/security";

/**
 * Server-only Midtrans Sandbox Webhook Simulator (Tahap 1-3 E2E testing ONLY).
 * Strictly disabled in production and whenever MIDTRANS_MODE !== sandbox.
 */
export async function POST(request: NextRequest) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.MIDTRANS_MODE?.trim().toLowerCase() !== "sandbox"
  ) {
    return NextResponse.json(
      { code: "SANDBOX_DISABLED", message: "Simulator pembayaran hanya aktif di mode sandbox non-produksi." },
      { status: 403 },
    );
  }

  const rl = await enforceRateLimit(request, "payment_simulate");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak permintaan simulasi pembayaran." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  const baseUrl = process.env.NETTI_BOS_API_URL?.trim().replace(/\/+$/, "") ?? "";
  const serverKey =
    process.env.MIDTRANS_SERVER_KEY?.trim() || "SB-Mid-server-sandbox-key";

  if (!baseUrl) {
    return NextResponse.json(
      { code: "NOT_CONFIGURED", message: "NETTI_BOS_API_URL belum dikonfigurasi." },
      { status: 503 },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 8192);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { code: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const parsed = simulatePaymentRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "INVALID_PARAMS",
        message: parsed.error.issues[0]?.message || "orderNo, totalAmount, dan action (PAID/EXPIRED) wajib valid.",
      },
      { status: 400 },
    );
  }

  const orderId = parsed.data.orderNo;
  const statusCode = parsed.data.action === "PAID" ? "200" : "202";
  const rawGrossAmount = `${Math.round(parsed.data.totalAmount)}.00`;
  const transactionStatus = parsed.data.action === "PAID" ? "settlement" : "expire";

  const signatureKey = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${rawGrossAmount}${serverKey}`, "utf8")
    .digest("hex");

  // Self-verify using constant-time verification helper
  const sigValid = verifyMidtransWebhookSignature({
    orderId,
    statusCode,
    grossAmount: rawGrossAmount,
    serverKey,
    receivedSignature: signatureKey,
  });
  if (!sigValid) {
    return NextResponse.json(
      { code: "SIGNATURE_ERROR", message: "Gagal memverifikasi tanda tangan simulasi." },
      { status: 500 },
    );
  }

  try {
    const res = await fetch(`${baseUrl}/api/storefront/payments/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_id: orderId,
        status_code: statusCode,
        gross_amount: rawGrossAmount,
        transaction_status: transactionStatus,
        payment_type: "qris",
        transaction_id: `sb-sim-${generateSecureId()}`,
        signature_key: signatureKey,
      }),
    });

    const json = (await res.json()) as Record<string, unknown>;
    return NextResponse.json(json, { status: res.status });
  } catch {
    return NextResponse.json(
      { code: "UNREACHABLE", message: "Gagal mengirim webhook simulasi ke Netti BOS." },
      { status: 503 },
    );
  }
}
