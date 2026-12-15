import { NextRequest, NextResponse } from "next/server";
import { referralTrackRequestSchema } from "@/lib/checkout-schema";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";

export async function POST(request: NextRequest) {
  const rl = await enforceRateLimit(request, "referral_track");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak permintaan referral." },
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

  const parsed = referralTrackRequestSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        code: "INVALID_ALIAS",
        message: parsed.error.issues[0]?.message || "Alias mitra tidak valid.",
      },
      { status: 400 },
    );
  }

  const alias = parsed.data.alias;
  const cookieDays = 14;
  const res = NextResponse.json(
    { ok: true, alias, attributionModel: "LAST_CLICK", cookieDays },
    { status: 200 },
  );

  res.cookies.set("netti_ref_verified", alias, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: cookieDays * 86_400,
  });

  return res;
}
