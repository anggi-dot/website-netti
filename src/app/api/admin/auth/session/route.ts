import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  ADMIN_SESSION_COOKIE_NAME,
  createAdminSessionToken,
  isAdminAuthRequired,
  resolveSafeRedirectTarget,
  verifyAdminRequest,
} from "@/lib/auth-security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody, timingSafeStringEqual } from "@/lib/security";

const adminLoginSchema = z
  .object({
    secret: z.string().trim().min(1, "Kunci akses admin wajib diisi.").max(256),
    next: z.string().max(512).optional(),
    returnTo: z.string().max(512).optional(),
  })
  .strict();

export async function GET(request: NextRequest) {
  const check = verifyAdminRequest(request);
  return NextResponse.json(
    {
      authenticated: check.authorized,
      authRequired: isAdminAuthRequired(),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const rl = await enforceRateLimit(request, "admin_auth");
  if (!rl.allowed) {
    return NextResponse.json(
      { code: "RATE_LIMITED", message: "Terlalu banyak percobaan login admin. Tunggu sebentar." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) } },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 4096);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { code: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const parsed = adminLoginSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Input tidak valid." },
      { status: 400 },
    );
  }

  // Strictly reject any open-redirect payload supplied in next / returnTo
  const rawRedirect = parsed.data.next ?? parsed.data.returnTo;
  const redirectCheck = resolveSafeRedirectTarget(rawRedirect, {
    fallback: "/admin/website/banners",
  });
  if (rawRedirect && redirectCheck.rejected) {
    return NextResponse.json(
      {
        code: "INVALID_REDIRECT_TARGET",
        message: "Tujuan pengalihan tidak diizinkan (hanya path internal relatif).",
      },
      { status: 400 },
    );
  }

  const configuredSecret = process.env.WEBSITE_ADMIN_API_SECRET?.trim() ?? "";
  if (!configuredSecret) {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        {
          code: "AUTH_NOT_CONFIGURED",
          message: "WEBSITE_ADMIN_API_SECRET wajib dikonfigurasi di produksi.",
        },
        { status: 503 },
      );
    }
    // Local dev convenience when secret is unset
    return NextResponse.json(
      { ok: true, redirectTo: redirectCheck.safeUrl },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!timingSafeStringEqual(parsed.data.secret, configuredSecret)) {
    return NextResponse.json(
      { code: "UNAUTHORIZED", message: "Kunci akses admin tidak valid." },
      { status: 401 },
    );
  }

  const token = createAdminSessionToken(configuredSecret);
  const res = NextResponse.json(
    { ok: true, redirectTo: redirectCheck.safeUrl },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );

  res.cookies.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60,
  });

  return res;
}

export async function DELETE() {
  const res = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
  res.cookies.set(ADMIN_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
