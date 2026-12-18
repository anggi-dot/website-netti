import {
  ALLOWED_BANNER_UPLOAD_MIME_TYPES,
  MAX_BANNER_UPLOAD_BYTES,
} from "./banner-schema";

export interface BannerUploadFileLike {
  name?: string;
  type: string;
  size: number;
}

export type BannerUploadPreflightResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Client-side UX guard only. The server re-validates MIME, size, and real
 * decoded image content before writing anything to disk.
 */
export function validateBannerUploadFile(
  file: BannerUploadFileLike,
): BannerUploadPreflightResult {
  const allowedTypes: readonly string[] = ALLOWED_BANNER_UPLOAD_MIME_TYPES;

  if (!file.type || !allowedTypes.includes(file.type)) {
    return {
      ok: false,
      message:
        "Format gambar tidak didukung. Gunakan JPG, PNG, atau WebP (SVG tidak diizinkan).",
    };
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, message: "File gambar kosong." };
  }

  if (file.size > MAX_BANNER_UPLOAD_BYTES) {
    return { ok: false, message: "Ukuran gambar maksimal 5 MB." };
  }

  return { ok: true };
}
