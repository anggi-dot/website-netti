import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanupOrphanedBannerAssets,
  extractBannerImageUrls,
  resolveBannerUploadPath,
} from "./banner-asset-cleanup";

let tempRoot = "";
let uploadsDir = "";

async function writeUpload(name: string): Promise<void> {
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, name), "test-image");
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

beforeEach(async () => {
  tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "netti-banner-cleanup-"));
  uploadsDir = path.join(tempRoot, "public", "banners", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
});

afterEach(async () => {
  if (tempRoot) {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

describe("Banner upload path verification", () => {
  it("accepts only flat upload filenames under /banners/uploads", () => {
    expect(resolveBannerUploadPath("/banners/uploads/old.webp", uploadsDir)).toBe(
      path.join(uploadsDir, "old.webp"),
    );
    expect(resolveBannerUploadPath("/banners/uploads/logo-mobile-1.png", uploadsDir)).toBe(
      path.join(uploadsDir, "logo-mobile-1.png"),
    );

    expect(resolveBannerUploadPath("/banners/hero-skincare.webp", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("/banners/hero-bundle.jpg", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("/banners/uploads/hero-skincare.webp", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("/banners/uploads/../hero-skincare.webp", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("/banners/uploads/sub/old.webp", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("/banners/uploads/old.svg", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("https://cdn.example/old.webp", uploadsDir)).toBeNull();
    expect(resolveBannerUploadPath("javascript:alert(1)", uploadsDir)).toBeNull();
  });
});

describe("Orphaned banner upload cleanup", () => {
  it("removes only unreferenced upload files and never fallback or shared assets", async () => {
    for (const name of ["orphan.webp", "shared.webp", "active.webp", "hero-custom.webp"]) {
      await writeUpload(name);
    }
    const fallbackPath = path.join(tempRoot, "public", "banners", "hero-skincare.webp");
    await fs.writeFile(fallbackPath, "fallback");

    const result = await cleanupOrphanedBannerAssets({
      uploadsDir,
      candidates: [
        "/banners/uploads/orphan.webp",
        "/banners/uploads/shared.webp",
        "/banners/uploads/active.webp",
        "/banners/uploads/hero-custom.webp",
        "/banners/uploads/../hero-skincare.webp",
        "/banners/hero-skincare.webp",
        "https://cdn.example/hero-skincare.webp",
        "/banners/uploads/missing.webp",
      ],
      remainingBanners: [
        { imageUrlDesktop: "/banners/uploads/shared.webp", imageUrlMobile: "/banners/uploads/shared.webp" },
        { imageUrlDesktop: "/banners/uploads/active.webp", imageUrlMobile: "/banners/hero-skincare.webp" },
      ],
    });

    expect(result.removedUrls).toEqual(["/banners/uploads/orphan.webp"]);
    expect(result.skippedUrls).toContain("/banners/uploads/shared.webp");
    expect(result.skippedUrls).toContain("/banners/uploads/active.webp");
    expect(result.skippedUrls).toContain("/banners/uploads/hero-custom.webp");
    expect(result.skippedUrls).toContain("/banners/uploads/../hero-skincare.webp");
    expect(result.skippedUrls).toContain("/banners/hero-skincare.webp");
    expect(result.skippedUrls).toContain("https://cdn.example/hero-skincare.webp");

    expect(await exists(path.join(uploadsDir, "orphan.webp"))).toBe(false);
    expect(await exists(path.join(uploadsDir, "shared.webp"))).toBe(true);
    expect(await exists(path.join(uploadsDir, "active.webp"))).toBe(true);
    expect(await exists(path.join(uploadsDir, "hero-custom.webp"))).toBe(true);
    expect(await exists(fallbackPath)).toBe(true);
  });

  it("deduplicates desktop/mobile image URLs from one banner", () => {
    expect(
      extractBannerImageUrls({
        imageUrlDesktop: "/banners/uploads/a.webp",
        imageUrlMobile: "/banners/uploads/a.webp",
      }),
    ).toEqual(["/banners/uploads/a.webp"]);
  });
});
