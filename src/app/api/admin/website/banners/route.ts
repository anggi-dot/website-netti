import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, createAdminBanner, fetchAdminBanners } from "@/lib/bos-client";
import { websiteBannerFormSchema } from "@/lib/banner-schema";
import { verifyAdminRequest } from "@/lib/auth-security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";

export async function GET(request: NextRequest) {
  const auth = verifyAdminRequest(request);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "UNAUTHORIZED", message: auth.reason || "Akses admin ditolak." },
      { status: 401 },
    );
  }

  try {
    const includeInactive = request.nextUrl.searchParams.get("includeInactive") !== "false";
    const banners = await fetchAdminBanners(includeInactive);
    return NextResponse.json({ banners }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Gagal memuat daftar banner." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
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
      { error: "RATE_LIMITED", message: "Terlalu banyak permintaan admin. Tunggu sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const raw =
    bodyResult.data && typeof bodyResult.data === "object" && !Array.isArray(bodyResult.data)
      ? (bodyResult.data as Record<string, unknown>)
      : {};

  // Explicit allow-list field extraction (zero raw object spread)
  const parsed = websiteBannerFormSchema.safeParse({
    title: typeof raw.title === "string" ? raw.title : "",
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle : "",
    ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : "",
    position: raw.position,
    imageUrlDesktop: typeof raw.imageUrlDesktop === "string" ? raw.imageUrlDesktop : "",
    imageUrlMobile: typeof raw.imageUrlMobile === "string" ? raw.imageUrlMobile : "",
    linkUrl: typeof raw.linkUrl === "string" ? raw.linkUrl : "",
    linkType: raw.linkType,
    isActive: Boolean(raw.isActive),
    sortOrder: Number(raw.sortOrder ?? 0),
    startDate: typeof raw.startDate === "string" ? raw.startDate : "",
    endDate: typeof raw.endDate === "string" ? raw.endDate : "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message || "Form banner tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const d = parsed.data;
    const banner = await createAdminBanner({
      title: d.title,
      subtitle: d.subtitle || null,
      ctaLabel: d.ctaLabel || null,
      position: d.position,
      imageUrlDesktop: d.imageUrlDesktop,
      imageUrlMobile: d.imageUrlMobile,
      linkUrl: d.linkUrl,
      linkType: d.linkType,
      isActive: d.isActive,
      sortOrder: d.sortOrder,
      startDate: d.startDate ? new Date(d.startDate).toISOString() : null,
      endDate: d.endDate ? new Date(d.endDate).toISOString() : null,
    });
    return NextResponse.json({ banner }, { status: 201 });
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Gagal membuat banner baru." },
      { status: 500 },
    );
  }
}
