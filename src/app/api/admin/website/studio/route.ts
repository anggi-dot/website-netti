import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { verifyAdminRequest } from "@/lib/auth-security";
import { captureServerError } from "@/lib/error-tracker";
import { enforceRateLimit } from "@/lib/rate-limit";
import { readStudioConfig, writeStudioConfig } from "@/lib/studio-store";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const auth = verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "UNAUTHORIZED", message: auth.reason || "Akses admin ditolak." },
      { status: 401 },
    );
  }

  const config = await readStudioConfig();
  return NextResponse.json({ config });
}

export async function PUT(request: NextRequest) {
  const auth = verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "UNAUTHORIZED", message: auth.reason || "Akses admin ditolak." },
      { status: 401 },
    );
  }

  const rl = await enforceRateLimit(request, "admin_write");
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Terlalu banyak perubahan. Coba lagi sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  try {
    const body = await request.json();
    const saved = await writeStudioConfig(body);
    revalidatePath("/");
    return NextResponse.json({ config: saved });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: err.issues[0]?.message || "Data layout studio tidak valid.",
        },
        { status: 400 },
      );
    }
    captureServerError({
      area: "admin_studio_put",
      code: "INTERNAL_ERROR",
      error: err,
    });
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Gagal menyimpan konfigurasi Website Studio." },
      { status: 500 },
    );
  }
}
