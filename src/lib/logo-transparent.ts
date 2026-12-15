import sharp from "sharp";

/**
 * Converts a logo with a solid white/near-white background into a crisp
 * transparent RGBA PNG while preserving the original foreground colors
 * (un-premultiplied anti-aliased edges prevent white halos on colored headers).
 */
export async function convertLogoToTransparentPng(
  input: Buffer | string,
  options?: { trim?: boolean; padX?: number; padY?: number },
): Promise<{ buffer: Buffer; width: number; height: number }> {
  const { data, info } = await sharp(input)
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

  const rendered = await pipeline
    .png({ compressionLevel: 9, palette: false })
    .toBuffer({ resolveWithObject: true });

  return {
    buffer: rendered.data,
    width: rendered.info.width,
    height: rendered.info.height,
  };
}
