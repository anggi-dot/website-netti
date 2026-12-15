import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, recordStorefrontLegalAcceptances } from "@/lib/bos-client";
import {
  accountRegistrationRequestSchema,
  marketingUnsubscribeRequestSchema,
} from "@/lib/checkout-schema";
import { LEGAL_POLICY_VERSION } from "@/lib/legal-config";
import { enforceRateLimit } from "@/lib/rate-limit";
import { generateSecureId, parseSafeJsonBody } from "@/lib/security";

function hashContactForAudit(value: string): string {
  return crypto
    .createHash("sha256")
    .update(value.trim().toLowerCase())
    .digest("hex")
    .slice(0, 16);
}

export async function POST(request: NextRequest) {
  const bodyResult = await parseSafeJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { code: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const rawObj =
    bodyResult.data && typeof bodyResult.data === "object"
      ? (bodyResult.data as Record<string, unknown>)
      : {};
  const action = rawObj.action;

  if (action === "UNSUBSCRIBE") {
    const rl = await enforceRateLimit(request, "marketing_unsubscribe");
    if (!rl.allowed) {
      return NextResponse.json(
        { code: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba lagi sebentar." },
        { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) } },
      );
    }

    const parsed = marketingUnsubscribeRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Data berhenti langganan tidak valid.",
        },
        { status: 400 },
      );
    }

    const contactHash = hashContactForAudit(parsed.data.contact);
    const userId = `unsub-${contactHash}`;

    try {
      const saved = await recordStorefrontLegalAcceptances({
        userId,
        entries: [{ policyType: "MARKETING_OPT_OUT", policyVersion: LEGAL_POLICY_VERSION }],
        contextSummary: {
          source: "WEBSITE_UNSUBSCRIBE",
          contactHash,
          reason: parsed.data.reason ?? null,
        },
      });

      return NextResponse.json(
        {
          ok: true,
          userId,
          records: saved.records,
          message:
            "Permintaan berhenti berlangganan promo telah dicatat. Anda tidak akan menerima pesan promosi lagi.",
        },
        { status: 201 },
      );
    } catch (err) {
      if (err instanceof BosConnectorError) {
        return NextResponse.json(
          { code: err.code, message: err.message },
          { status: err.status },
        );
      }
      return NextResponse.json(
        { code: "UNREACHABLE", message: "Gagal mencatat permintaan unsubscribe saat ini." },
        { status: 503 },
      );
    }
  }

  const rl = await enforceRateLimit(request, "legal_register");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak percobaan pendaftaran. Coba lagi sebentar." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) } },
    );
  }

  const parsed = accountRegistrationRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message || "Data pendaftaran tidak valid.",
      },
      { status: 400 },
    );
  }

  const memberUserId = `usr-${generateSecureId()}`;
  const version = parsed.data.policyVersion || LEGAL_POLICY_VERSION;
  const entries: Array<{
    policyType: "TERMS" | "PRIVACY_POLICY" | "MARKETING_OPT_IN";
    policyVersion: string;
  }> = [
    { policyType: "TERMS", policyVersion: version },
    { policyType: "PRIVACY_POLICY", policyVersion: version },
  ];
  if (parsed.data.marketingOptIn) {
    entries.push({ policyType: "MARKETING_OPT_IN", policyVersion: version });
  }

  try {
    const saved = await recordStorefrontLegalAcceptances({
      userId: memberUserId,
      entries,
      contextSummary: {
        source: "WEBSITE_REGISTRATION",
        name: parsed.data.name,
        whatsappHash: hashContactForAudit(parsed.data.whatsapp),
        hasEmail: Boolean(parsed.data.email),
        marketingOptIn: parsed.data.marketingOptIn,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        userId: memberUserId,
        policyVersion: version,
        records: saved.records,
        message: "Pendaftaran akun & bukti persetujuan legal berhasil tercatat.",
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { code: "UNREACHABLE", message: "Gagal menyimpan pendaftaran ke server saat ini." },
      { status: 503 },
    );
  }
}
