import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { ZodError } from "zod";
import { bannerUploadMetaSchema } from "@/lib/banner-schema";
import { verifyAdminRequest } from "@/lib/auth-security";
import { captureServerError } from "@/lib/error-tracker";
import { convertLogoToTransparentPng } from "@/lib/logo-transparent";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const ALLOWED_DECODED_FORMATS = new Set(["jpeg", "png", "webp"]);
const MAX_INPUT_PIXELS = 25_000_000; // Defends against decompression pixel-bomb attacks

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
      { error: "RATE_LIMITED", message: "Terlalu banyak unggahan gambar. Tunggu sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const rawVariant = String(formData.get("variant") || "desktop").toLowerCase();
    const removeWhiteBg = String(formData.get("removeWhiteBg") || "").toLowerCase() === "true";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "FILE_REQUIRED", message: "Pilih file gambar banner (JPG, PNG, atau WebP)." },
        { status: 400 },
      );
    }

    const meta = bannerUploadMetaSchema.parse({
      variant: rawVariant === "mobile" ? "mobile" : "desktop",
      mimeType: file.type,
      sizeBytes: file.size,
    });

    const inputBuffer = Buffer.from(await file.arrayBuffer());

    // Verify true binary image header via Sharp metadata (defeats spoofed MIME types & pixel bombs)
    const probed = await sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    if (!probed.format || !ALLOWED_DECODED_FORMATS.has(probed.format)) {
      return NextResponse.json(
        {
          error: "INVALID_IMAGE_CONTENT",
          message: "Konten file bukan gambar JPG, PNG, atau WebP yang valid.",
        },
        { status: 400 },
      );
    }

    const maxW = meta.variant === "desktop" ? 1600 : 900;
    const maxH = meta.variant === "desktop" ? 760 : 600;

    const uploadsDir = path.join(process.cwd(), "public", "banners", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    if (removeWhiteBg) {
      const transparent = await convertLogoToTransparentPng(inputBuffer, { trim: true });
      const filename = `logo-${meta.variant}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.png`;
      await fs.writeFile(path.join(uploadsDir, filename), transparent.buffer);
      return NextResponse.json({
        url: `/banners/uploads/${filename}`,
        width: transparent.width,
        height: transparent.height,
        sizeBytes: transparent.buffer.length,
        format: "png",
      });
    }

    // Auto-rotate, strip EXIF/metadata (default in sharp), resize, and encode to WebP
    const processed = await sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize(maxW, maxH, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86, effort: 4 })
      .toBuffer({ resolveWithObject: true });

    const filename = `banner-${meta.variant}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.webp`;
    const filePath = path.join(uploadsDir, filename);
    await fs.writeFile(filePath, processed.data);

    return NextResponse.json({
      url: `/banners/uploads/${filename}`,
      width: processed.info.width,
      height: processed.info.height,
      sizeBytes: processed.info.size,
      format: "webp",
    });
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message:
            err.issues[0]?.message ||
            "Format atau ukuran gambar tidak valid (maks. 5 MB, JPG/PNG/WebP).",
        },
        { status: 400 },
      );
    }
    const logged = captureServerError({
      area: "api_admin_banner_upload_sharp",
      code: "UPLOAD_ERROR",
      error: err,
    });
    return NextResponse.json(
      {
        error: "UPLOAD_ERROR",
        errorId: logged.errorId,
        message: "Gagal memproses gambar banner dengan Sharp.",
      },
      { status: 400 },
    );
  }
}
