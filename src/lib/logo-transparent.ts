import sharp from "sharp";
import { MAX_BANNER_UPLOAD_PIXELS } from "./banner-schema";

export const MAX_LOGO_OUTPUT_BYTES = 2 * 1024 * 1024;
export const DEFAULT_LOGO_MAX_WIDTH = 1600;
export const DEFAULT_LOGO_MAX_HEIGHT = 1600;

const MAX_SHRINK_ATTEMPTS = 6;
const MIN_SHRINK_FACTOR = 0.25;
const MAX_SHRINK_FACTOR = 0.9;

export interface ConvertLogoOptions {
  trim?: boolean;
  padX?: number;
  padY?: number;
  maxWidth?: number;
  maxHeight?: number;
  maxInputPixels?: number;
  maxOutputBytes?: number;
}

interface EncodedPng {
  buffer: Buffer;
  width: number;
  height: number;
}

function positiveInteger(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.floor(value));
}

async function renderPng(
  input: Buffer,
  options: {
    maxInputPixels: number;
    width?: number;
    height?: number;
    palette?: boolean;
  },
): Promise<EncodedPng> {
  let pipeline = sharp(input, { limitInputPixels: options.maxInputPixels });

  if (typeof options.width === "number" && typeof options.height === "number") {
    pipeline = pipeline.resize({
      width: options.width,
      height: options.height,
      fit: "inside",
      withoutEnlargement: true,
    });
  }

  const rendered = await pipeline
    .png({
      compressionLevel: 9,
      effort: 10,
      palette: options.palette ?? false,
      ...(options.palette ? { quality: 90 } : {}),
    })
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: rendered.data,
    width: rendered.info.width,
    height: rendered.info.height,
  };
}

async function shrinkPngToBudget(
  start: EncodedPng,
  options: {
    maxInputPixels: number;
    maxOutputBytes: number;
    palette: boolean;
  },
): Promise<EncodedPng> {
  let current = start;

  for (let attempt = 0; attempt < MAX_SHRINK_ATTEMPTS; attempt += 1) {
    if (current.buffer.length <= options.maxOutputBytes) break;

    const sizeRatio = Math.sqrt(options.maxOutputBytes / current.buffer.length);
    const factor = Math.max(
      MIN_SHRINK_FACTOR,
      Math.min(MAX_SHRINK_FACTOR, sizeRatio * 0.95),
    );
    const nextWidth = Math.max(1, Math.floor(current.width * factor));
    const nextHeight = Math.max(1, Math.floor(current.height * factor));

    if (nextWidth >= current.width && nextHeight >= current.height) break;

    const next = await renderPng(current.buffer, {
      maxInputPixels: options.maxInputPixels,
      width: nextWidth,
      height: nextHeight,
      palette: options.palette,
    });

    if (next.width >= current.width && next.height >= current.height) break;
    current = next;
  }

  return current;
}

/**
 * Converts a logo with a solid white/near-white background into a crisp
 * transparent RGBA PNG while preserving the original foreground colors
 * (un-premultiplied anti-aliased edges prevent white halos on colored headers).
 *
 * Input pixels, output dimensions, and output PNG bytes are all bounded so the
 * `removeWhiteBg` upload path cannot bypass the banner upload safeguards.
 */
export async function convertLogoToTransparentPng(
  input: Buffer | string,
  options?: ConvertLogoOptions,
): Promise<{ buffer: Buffer; width: number; height: number }> {
  const maxInputPixels = positiveInteger(
    options?.maxInputPixels,
    MAX_BANNER_UPLOAD_PIXELS,
  );
  const maxWidth = positiveInteger(options?.maxWidth, DEFAULT_LOGO_MAX_WIDTH);
  const maxHeight = positiveInteger(options?.maxHeight, DEFAULT_LOGO_MAX_HEIGHT);
  const maxOutputBytes = positiveInteger(
    options?.maxOutputBytes,
    MAX_LOGO_OUTPUT_BYTES,
  );

  const { data, info } = await sharp(input, {
    limitInputPixels: maxInputPixels,
  })
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.from(data);
  const channels = info.channels; // 4 (RGBA)

  for (let i = 0; i < out.length; i += channels) {
    const r = out[i];
    const g = out[i + 1];
    const b = out[i + 2];
    const aOrig = out[i + 3];

    if (aOrig === 0) continue;

    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;

    // Pure / near-white background pixel -> fully transparent
    if (minC >= 245 && sat <= 14) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = 0;
      continue;
    }

    // Soft anti-aliased edge transitioning into white -> smooth alpha + un-premultiply against white
    if (minC > 205 && sat < 65) {
      const alphaFloat = Math.max(0, Math.min(1, (248 - minC) / 43));
      if (alphaFloat <= 0.02) {
        out[i] = 0;
        out[i + 1] = 0;
        out[i + 2] = 0;
        out[i + 3] = 0;
      } else {
        const unpremul = (c: number) =>
          Math.max(0, Math.min(255, Math.round((c - 255 * (1 - alphaFloat)) / alphaFloat)));
        out[i] = unpremul(r);
        out[i + 1] = unpremul(g);
        out[i + 2] = unpremul(b);
        out[i + 3] = Math.round((aOrig / 255) * alphaFloat * 255);
      }
    }
  }

  let pipeline = sharp(out, {
    raw: { width: info.width, height: info.height, channels: 4 },
  });

  if (options?.trim !== false) {
    pipeline = pipeline.trim();
  }

  const padX = options?.padX ?? 6;
  const padY = options?.padY ?? 4;
  if (padX > 0 || padY > 0) {
    pipeline = pipeline.extend({
      top: padY,
      bottom: padY,
      left: padX,
      right: padX,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  }

  const initial = await pipeline
    .png({ compressionLevel: 9, palette: false })
    .toBuffer({ resolveWithObject: true });

  let current: EncodedPng = {
    buffer: initial.data,
    width: initial.info.width,
    height: initial.info.height,
  };

  if (current.width > maxWidth || current.height > maxHeight) {
    current = await renderPng(current.buffer, {
      maxInputPixels,
      width: maxWidth,
      height: maxHeight,
    });
  }

  current = await shrinkPngToBudget(current, {
    maxInputPixels,
    maxOutputBytes,
    palette: false,
  });

  if (current.buffer.length > maxOutputBytes) {
    // Palette PNG is a smaller fallback for flat logos when 24-bit RGBA is too large.
    const paletted = await renderPng(current.buffer, {
      maxInputPixels,
      width: current.width,
      height: current.height,
      palette: true,
    });
    current = await shrinkPngToBudget(paletted, {
      maxInputPixels,
      maxOutputBytes,
      palette: true,
    });
  }

  if (current.buffer.length > maxOutputBytes) {
    throw new Error("LOGO_OUTPUT_TOO_LARGE");
  }

  return current;
}
