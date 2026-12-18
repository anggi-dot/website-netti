import { NextRequest, NextResponse } from "next/server";
import { BosConnectorError, deleteAdminBanner, fetchAdminBanners, updateAdminBanner } from "@/lib/bos-client";
import {
  cleanupOrphanedBannerAssets,
  extractBannerImageUrls,
} from "@/lib/banner-asset-cleanup";
import { websiteBannerPatchSchema } from "@/lib/banner-schema";
import { verifyAdminRequest } from "@/lib/auth-security";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseSafeJsonBody } from "@/lib/security";

const SAFE_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function findBannerImageUrls(id: string): Promise<string[]> {
  try {
    const banners = await fetchAdminBanners(true);
    const existing = banners.find((banner) => banner.id === id);
    return existing ? extractBannerImageUrls(existing) : [];
  } catch {
    // Cleanup is best-effort and must never block a valid admin mutation.
    return [];
  }
}

async function cleanupBannerImages(candidateUrls: string[]): Promise<void> {
  if (candidateUrls.length === 0) return;
  try {
    const remainingBanners = await fetchAdminBanners(true);
    await cleanupOrphanedBannerAssets({ candidates: candidateUrls, remainingBanners });
  } catch {
    // Leave an orphan for later cleanup rather than failing the mutation.
  }
}
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!SAFE_UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "INVALID_ID", message: "ID banner tidak valid." },
      { status: 400 },
    );
  }

  const bodyResult = await parseSafeJsonBody(request, 16_384);
  if (!bodyResult.ok) {
    return NextResponse.json(
      { error: bodyResult.code, message: bodyResult.message },
      { status: bodyResult.status },
    );
  }

  const parsed = websiteBannerPatchSchema.safeParse(bodyResult.data);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message || "Perubahan banner tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const d = parsed.data;
    const payload: Record<string, unknown> = {};
    if (d.title !== undefined) payload.title = d.title;
    if (d.subtitle !== undefined) payload.subtitle = d.subtitle || null;
    if (d.ctaLabel !== undefined) payload.ctaLabel = d.ctaLabel || null;
    if (d.position !== undefined) payload.position = d.position;
    if (d.imageUrlDesktop !== undefined) payload.imageUrlDesktop = d.imageUrlDesktop;
    if (d.imageUrlMobile !== undefined) payload.imageUrlMobile = d.imageUrlMobile;
    if (d.linkUrl !== undefined) payload.linkUrl = d.linkUrl;
    if (d.linkType !== undefined) payload.linkType = d.linkType;
    if (d.isActive !== undefined) payload.isActive = d.isActive;
    if (d.sortOrder !== undefined) payload.sortOrder = d.sortOrder;
    if (d.startDate !== undefined) {
      payload.startDate = d.startDate && d.startDate.trim() ? new Date(d.startDate).toISOString() : null;
    }
    if (d.endDate !== undefined) {
      payload.endDate = d.endDate && d.endDate.trim() ? new Date(d.endDate).toISOString() : null;
    }
    const previousImageUrls = await findBannerImageUrls(id);
    const banner = await updateAdminBanner(id, payload);
    await cleanupBannerImages(previousImageUrls);
    return NextResponse.json({ banner });
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Gagal memperbarui banner." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  if (!SAFE_UUID_REGEX.test(id)) {
    return NextResponse.json(
      { error: "INVALID_ID", message: "ID banner tidak valid." },
      { status: 400 },
    );
  }

  try {
    const previousImageUrls = await findBannerImageUrls(id);
    const result = await deleteAdminBanner(id);
    await cleanupBannerImages(previousImageUrls);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof BosConnectorError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "INTERNAL_ERROR", message: "Gagal menghapus banner." },
      { status: 500 },
    );
  }
}
