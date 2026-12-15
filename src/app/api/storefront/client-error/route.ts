import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { captureServerError } from "@/lib/error-tracker";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";

const clientErrorSchema = z
  .object({
    area: z.string().trim().min(1).max(80).default("frontend_boundary"),
    message: z.string().trim().min(1).max(320),
    digest: z.string().trim().max(120).optional(),
    pathname: z.string().trim().max(200).optional(),
  })
  .strict();

export async function POST(request: NextRequest) {
  const rl = await enforceRateLimit(request, "referral_track");
  if (!rl.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  const bodyResult = await parseSafeJsonBody(request, 4096);
  if (!bodyResult.ok) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = clientErrorSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const entry = captureServerError({
    area: parsed.data.area,
    code: "CLIENT_RUNTIME_ERROR",
    error: parsed.data.message,
    meta: {
      digest: parsed.data.digest ?? null,
      pathname: parsed.data.pathname ?? null,
    },
  });

  return NextResponse.json({ ok: true, errorId: entry.errorId }, { status: 202 });
}
