import fs from "node:fs/promises";
import path from "node:path";

const BANNER_UPLOADS_URL_PREFIX = "/banners/uploads/";
const SAFE_UPLOAD_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const ALLOWED_UPLOAD_EXTENSION = /\.(webp|png|jpg|jpeg)$/i;
const FALLBACK_HERO_BASENAME = /^hero-.*\.(webp|jpe?g)$/i;

export interface BannerImageReference {
  imageUrlDesktop?: string | null;
  imageUrlMobile?: string | null;
}

export interface BannerAssetCleanupResult {
  removedUrls: string[];
  skippedUrls: string[];
}

export function getBannerUploadsDir(): string {
  return path.join(process.cwd(), "public", "banners", "uploads");
}

/**
 * Only paths of the form `/banners/uploads/<safe-file>` resolve. Fallback assets
 * (`/banners/hero-*.webp|jpg`), external URLs, traversal segments, and anything
 * outside the uploads directory return null.
 */
export function resolveBannerUploadPath(
  url: string | null | undefined,
  uploadsDir: string = getBannerUploadsDir(),
): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed.startsWith(BANNER_UPLOADS_URL_PREFIX)) return null;

  const filename = trimmed.slice(BANNER_UPLOADS_URL_PREFIX.length);
  if (
    !filename ||
    filename.includes("/") ||
    filename.includes("\\") ||
    filename.includes("..") ||
    !SAFE_UPLOAD_FILENAME.test(filename) ||
    FALLBACK_HERO_BASENAME.test(filename) ||
    !ALLOWED_UPLOAD_EXTENSION.test(filename)
  ) {
    return null;
  }

  const base = path.resolve(/*turbopackIgnore: true*/ uploadsDir);
  const target = path.resolve(base, filename);
  const relative = path.relative(base, target);
  if (
    !relative ||
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    relative.includes(path.sep)
  ) {
    return null;
  }

  return target;
}

export function extractBannerImageUrls(banner: BannerImageReference): string[] {
  const urls = new Set<string>();
  for (const value of [banner.imageUrlDesktop, banner.imageUrlMobile]) {
    if (typeof value === "string" && value.trim()) {
      urls.add(value.trim());
    }
  }
  return Array.from(urls);
}

/**
 * Deletes candidate upload files that are inside `public/banners/uploads`,
 * are not fallback assets, and are not referenced by any banner that remains
 * after the mutation. Missing files and unsafe paths are skipped safely.
 */
export async function cleanupOrphanedBannerAssets(params: {
  candidates: string[];
  remainingBanners: BannerImageReference[];
  uploadsDir?: string;
}): Promise<BannerAssetCleanupResult> {
  const uploadsDir = params.uploadsDir ?? getBannerUploadsDir();
  const referencedPaths = new Set<string>();
  for (const banner of params.remainingBanners) {
    for (const url of extractBannerImageUrls(banner)) {
      const resolved = resolveBannerUploadPath(url, uploadsDir);
      if (resolved) referencedPaths.add(resolved);
    }
  }

  const removedUrls: string[] = [];
  const skippedUrls: string[] = [];
  const seen = new Set<string>();

  for (const candidate of params.candidates) {
    if (typeof candidate !== "string") continue;
    const trimmed = candidate.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);

    const targetPath = resolveBannerUploadPath(trimmed, uploadsDir);
    if (!targetPath || referencedPaths.has(targetPath)) {
      skippedUrls.push(trimmed);
      continue;
    }

    try {
      const stat = await fs.lstat(targetPath);
      if (!stat.isFile() || stat.isSymbolicLink()) {
        skippedUrls.push(trimmed);
        continue;
      }
      await fs.unlink(targetPath);
      removedUrls.push(trimmed);
    } catch {
      // Missing files and filesystem races must never break the banner mutation.
      skippedUrls.push(trimmed);
    }
  }

  return { removedUrls, skippedUrls };
}
