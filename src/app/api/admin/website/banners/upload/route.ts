import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { ZodError } from "zod";
import {
  bannerUploadMetaSchema,
  MAX_BANNER_UPLOAD_BYTES,
  MAX_BANNER_UPLOAD_PIXELS,
  MAX_BANNER_UPLOAD_REQUEST_BYTES,
} from "@/lib/banner-schema";
import { verifyAdminRequest } from "@/lib/auth-security";
import { captureServerError } from "@/lib/error-tracker";
import {
  convertLogoToTransparentPng,
  MAX_LOGO_OUTPUT_BYTES,
} from "@/lib/logo-transparent";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const ALLOWED_DECODED_FORMATS = new Set(["jpeg", "png", "webp"]);
const MAX_INPUT_PIXELS = MAX_BANNER_UPLOAD_PIXELS; // Defends against decompression pixel-bomb attacks

function isSharpPixelLimitError(err: unknown): boolean {
  return (
    err instanceof Error &&
    /pixel limit|too many pixels|exceeds.*pixels|input image exceeds/i.test(err.message)
  );
}

function buildUploadFilePath(uploadsDir: string, filename: string): string {
  const base = path.resolve(uploadsDir);
  const target = path.resolve(base, filename);
  const relative = path.relative(base, target);

  if (
    !relative ||
    relative.startsWith("..") ||
    path.isAbsolute(relative) ||
    relative.includes(path.sep)
  ) {
    throw new Error("INVALID_UPLOAD_PATH");
  }

  return target;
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
      { error: "RATE_LIMITED", message: "Terlalu banyak unggahan gambar. Tunggu sebentar." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rl.resetMs / 1000)) },
      },
    );
  }

  // Reject an oversized request before Next buffers/parses the multipart body.
  const rawContentLength = request.headers.get("content-length");
  if (rawContentLength !== null) {
    const trimmedLength = rawContentLength.trim();
    const contentLength = trimmedLength ? Number(trimmedLength) : Number.NaN;

    if (!Number.isFinite(contentLength) || contentLength < 0) {
      return NextResponse.json(
        { error: "INVALID_CONTENT_LENGTH", message: "Header Content-Length tidak valid." },
        { status: 400 },
      );
    }

    if (contentLength > MAX_BANNER_UPLOAD_REQUEST_BYTES) {
      return NextResponse.json(
        {
          error: "PAYLOAD_TOO_LARGE",
          message: "Ukuran unggahan melebihi batas aman (maks. 5 MB + overhead multipart).",
        },
        { status: 413 },
      );
    }
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch (err) {
    const logged = captureServerError({
      area: "api_admin_banner_upload_multipart",
      code: "INVALID_MULTIPART",
      error: err,
      level: "warn",
    });
    return NextResponse.json(
      {
        error: "INVALID_MULTIPART",
        errorId: logged.errorId,
        message: "Body multipart tidak valid atau rusak.",
      },
      { status: 400 },
    );
  }

  try {
    const file = formData.get("file");
    const rawVariant = String(formData.get("variant") || "desktop").toLowerCase();
    const removeWhiteBg = String(formData.get("removeWhiteBg") || "").toLowerCase() === "true";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "FILE_REQUIRED", message: "Pilih file gambar banner (JPG, PNG, atau WebP)." },
        { status: 400 },
      );
    }

    // Check the declared file size before allocating an ArrayBuffer for its bytes.
    if (file.size > MAX_BANNER_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "PAYLOAD_TOO_LARGE", message: "Ukuran gambar maksimal 5 MB." },
        { status: 413 },
      );
    }

    const meta = bannerUploadMetaSchema.parse({
      variant: rawVariant === "mobile" ? "mobile" : "desktop",
      mimeType: file.type,
      sizeBytes: file.size,
    });

    const inputBuffer = Buffer.from(await file.arrayBuffer());

    // Verify true binary image header via Sharp metadata (defeats spoofed MIME types & pixel bombs)
    let probed: Awaited<ReturnType<ReturnType<typeof sharp>["metadata"]>>;
    try {
      probed = await sharp(inputBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    } catch (err) {
      if (isSharpPixelLimitError(err)) {
        return NextResponse.json(
          { error: "IMAGE_TOO_LARGE", message: "Resolusi gambar melebihi batas 25 MP." },
          { status: 400 },
        );
      }
      return NextResponse.json(
        {
          error: "INVALID_IMAGE_CONTENT",
          message: "Konten file bukan gambar JPG, PNG, atau WebP yang valid.",
        },
        { status: 400 },
      );
    }
    if (!probed.format || !ALLOWED_DECODED_FORMATS.has(probed.format)) {
      return NextResponse.json(
        {
          error: "INVALID_IMAGE_CONTENT",
          message: "Konten file bukan gambar JPG, PNG, atau WebP yang valid.",
        },
        { status: 400 },
      );
    }

    if (
      probed.width &&
      probed.height &&
      probed.width * probed.height > MAX_INPUT_PIXELS
    ) {
      return NextResponse.json(
        { error: "IMAGE_TOO_LARGE", message: "Resolusi gambar melebihi batas 25 MP." },
        { status: 400 },
      );
    }

    const maxW = meta.variant === "desktop" ? 1600 : 900;
    const maxH = meta.variant === "desktop" ? 760 : 600;

    const uploadsDir = path.resolve(process.cwd(), "public", "banners", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    if (removeWhiteBg) {
      const transparent = await convertLogoToTransparentPng(inputBuffer, {
        trim: true,
        maxWidth: maxW,
        maxHeight: maxH,
        maxInputPixels: MAX_INPUT_PIXELS,
        maxOutputBytes: MAX_LOGO_OUTPUT_BYTES,
      });
      const filename = `logo-${meta.variant}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.png`;
      const filePath = buildUploadFilePath(uploadsDir, filename);
      await fs.writeFile(filePath, transparent.buffer);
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
    const filePath = buildUploadFilePath(uploadsDir, filename);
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

    if (isSharpPixelLimitError(err)) {
      return NextResponse.json(
        { error: "IMAGE_TOO_LARGE", message: "Resolusi gambar melebihi batas 25 MP." },
        { status: 400 },
      );
    }

    if (err instanceof Error && err.message === "LOGO_OUTPUT_TOO_LARGE") {
      return NextResponse.json(
        {
          error: "IMAGE_TOO_LARGE",
          message: "Hasil PNG logo melebihi batas ukuran output yang diizinkan.",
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
