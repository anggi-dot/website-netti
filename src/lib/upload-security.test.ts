import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { NextRequest } from "next/server";
import { POST as uploadPOST } from "../app/api/admin/website/banners/upload/route";
import {
  ALLOWED_BANNER_UPLOAD_MIME_TYPES,
  MAX_BANNER_UPLOAD_BYTES,
  MAX_BANNER_UPLOAD_REQUEST_BYTES,
} from "./banner-schema";
import { validateBannerUploadFile } from "./banner-upload";
import {
  convertLogoToTransparentPng,
  MAX_LOGO_OUTPUT_BYTES,
} from "./logo-transparent";
import { resetMemoryRateLimiterForTests } from "./rate-limit";

const TEST_SECRET = "test-admin-secret-upload-security-2026";
const uploadsDir = path.join(process.cwd(), "public", "banners", "uploads");
const outsideTargets = [
  path.join(process.cwd(), "public", "evil.png"),
  path.join(process.cwd(), "public", "banners", "evil.png"),
  path.join(process.cwd(), "evil.png"),
];

let existingFiles = new Set<string>();
let existingOutsideTargets = new Set<string>();
let hugePng: Buffer;

const prevSecret = process.env.WEBSITE_ADMIN_API_SECRET;
const prevRequire = process.env.REQUIRE_ADMIN_AUTH;

beforeAll(async () => {
  await fs.mkdir(uploadsDir, { recursive: true });
  existingFiles = new Set(await fs.readdir(uploadsDir));
  existingOutsideTargets = new Set<string>();
  for (const target of outsideTargets) {
    try {
      await fs.access(target);
      existingOutsideTargets.add(target);
    } catch {
      // Expected: traversal targets should not exist before the test.
    }
  }
  hugePng = await sharp({
    create: {
      width: 5000,
      height: 5001,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .png({ compressionLevel: 9, effort: 1 })
    .toBuffer();
}, 30_000);

afterAll(async () => {
  const currentFiles = await fs.readdir(uploadsDir);
  for (const name of currentFiles) {
    if (!existingFiles.has(name)) {
      await fs.rm(path.join(uploadsDir, name), { force: true });
    }
  }
  for (const target of outsideTargets) {
    if (!existingOutsideTargets.has(target)) {
      await fs.rm(target, { force: true });
    }
  }
  if (prevSecret === undefined) delete process.env.WEBSITE_ADMIN_API_SECRET;
  else process.env.WEBSITE_ADMIN_API_SECRET = prevSecret;
  if (prevRequire === undefined) delete process.env.REQUIRE_ADMIN_AUTH;
  else process.env.REQUIRE_ADMIN_AUTH = prevRequire;
});

beforeEach(() => {
  process.env.WEBSITE_ADMIN_API_SECRET = TEST_SECRET;
  delete process.env.REQUIRE_ADMIN_AUTH;
  resetMemoryRateLimiterForTests();
});

async function makeLogoPng(width = 640, height = 480): Promise<Buffer> {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="100%" height="100%" fill="#ffffff"/>
      <rect x="${Math.round(width * 0.2)}" y="${Math.round(height * 0.25)}" width="${Math.round(width * 0.6)}" height="${Math.round(height * 0.5)}" rx="24" fill="#F74D8B"/>
    </svg>
  `;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function makeNoisyPng(width = 600, height = 600): Promise<Buffer> {
  const raw = Buffer.alloc(width * height * 3);
  for (let i = 0; i < raw.length; i += 1) {
    raw[i] = (i * 37 + (i >> 3) * 17) & 255;
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .png({ compressionLevel: 0 })
    .toBuffer();
}

function makeRequest(
  formDataOrError: FormData | Error,
  options: { contentLength?: string; includeSecret?: boolean } = {},
) {
  const headers = new Headers();
  if (options.contentLength !== undefined) {
    headers.set("content-length", options.contentLength);
  }
  if (options.includeSecret !== false) {
    headers.set("x-admin-secret", TEST_SECRET);
  }
  const formData = vi.fn(async () => {
    if (formDataOrError instanceof Error) throw formDataOrError;
    return formDataOrError;
  });
  const request = { headers, formData } as unknown as NextRequest;
  return { request, formData };
}

function makeUploadFormData(
  file: File,
  options: { variant?: string; removeWhiteBg?: boolean } = {},
): FormData {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("variant", options.variant ?? "desktop");
  if (options.removeWhiteBg) fd.append("removeWhiteBg", "true");
  return fd;
}

function toBlobPart(buffer: Buffer): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(buffer.byteLength);
  copy.set(buffer);
  return copy;
}

async function jsonOf(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}


describe("Banner upload request guards", () => {
  it("rejects oversized Content-Length with 413 before parsing multipart", async () => {
    const { request, formData } = makeRequest(makeUploadFormData(new File(["x"], "a.png", { type: "image/png" })), {
      contentLength: String(MAX_BANNER_UPLOAD_REQUEST_BYTES + 1),
    });

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(413);
    expect(json.error).toBe("PAYLOAD_TOO_LARGE");
    expect(formData).not.toHaveBeenCalled();
  });

  it("rejects a file larger than 5 MB with 413 before reading it into a buffer", async () => {
    const bigFile = new File([new Uint8Array(MAX_BANNER_UPLOAD_BYTES + 1)], "big.png", {
      type: "image/png",
    });
    const { request } = makeRequest(makeUploadFormData(bigFile));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(413);
    expect(json.error).toBe("PAYLOAD_TOO_LARGE");
  });

  it("returns a clean 400 when multipart parsing fails without leaking the error", async () => {
    const parseError = new Error("Invalid multipart boundary at line 42");
    const { request } = makeRequest(parseError);

    const response = await uploadPOST(request);
    const json = await jsonOf(response);
    const serialized = JSON.stringify(json);

    expect(response.status).toBe(400);
    expect(json.error).toBe("INVALID_MULTIPART");
    expect(serialized).not.toContain("Invalid multipart boundary");
    expect(serialized).not.toContain("stack");
  });

  it("rejects non-image content disguised as PNG", async () => {
    const fakePng = new File(["<html><script>alert(1)</script></html>"], "fake.png", {
      type: "image/png",
    });
    const { request } = makeRequest(makeUploadFormData(fakePng));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(400);
    expect(json.error).toBe("INVALID_IMAGE_CONTENT");
  });

  it("rejects a GIF whose real format is outside the allowlist even when declared as PNG", async () => {
    const gif = Buffer.from(
      "R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==",
      "base64",
    );
    const file = new File([toBlobPart(gif)], "spoof.png", { type: "image/png" });
    const { request } = makeRequest(makeUploadFormData(file));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(400);
    expect(json.error).toBe("INVALID_IMAGE_CONTENT");
  });

  it("rejects SVG and unsupported declared MIME types", async () => {
    const svg = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
      "banner.svg",
      { type: "image/svg+xml" },
    );
    const { request } = makeRequest(makeUploadFormData(svg));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(400);
    expect(json.error).toBe("VALIDATION_ERROR");
  });

  it("rejects images above 25 MP", async () => {
    const file = new File([toBlobPart(hugePng)], "huge.png", { type: "image/png" });
    const { request } = makeRequest(makeUploadFormData(file));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(400);
    expect(json.error).toBe("IMAGE_TOO_LARGE");
  }, 30_000);
});

describe("Banner upload path safety", () => {
  it("ignores an uploaded traversal filename and stores the file only in public/banners/uploads", async () => {
    const png = await makeLogoPng(640, 480);
    const traversal = new File([toBlobPart(png)], "../../evil.png", { type: "image/png" });
    const { request } = makeRequest(makeUploadFormData(traversal));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);
    const url = String(json.url ?? "");

    expect(response.status).toBe(200);
    expect(url).toMatch(/^\/banners\/uploads\/banner-desktop-\d+-[a-f0-9]{12}\.webp$/);
    expect(url).not.toContain("evil");

    const storedPath = path.resolve(process.cwd(), "public", url.replace(/^\//, ""));
    expect(storedPath.startsWith(`${uploadsDir}${path.sep}`)).toBe(true);
    await expect(fs.access(storedPath)).resolves.toBeUndefined();

    for (const target of outsideTargets) {
      await expect(fs.access(target)).rejects.toThrow();
    }
  });

  it("writes a valid webp for a valid PNG upload", async () => {
    const png = await makeLogoPng(640, 480);
    const file = new File([toBlobPart(png)], "banner.png", { type: "image/png" });
    const { request } = makeRequest(makeUploadFormData(file, { variant: "mobile" }));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);

    expect(response.status).toBe(200);
    expect(json.format).toBe("webp");
    expect(Number(json.width)).toBeLessThanOrEqual(900);
    expect(Number(json.height)).toBeLessThanOrEqual(600);
    expect(String(json.url)).toMatch(/^\/banners\/uploads\/banner-mobile-/);
  });
});

describe("removeWhiteBg logo hardening", () => {
  it("limits output dimensions, keeps alpha, and stays within the PNG size cap", async () => {
    const largeLogo = await makeLogoPng(2000, 1600);
    const file = new File([toBlobPart(largeLogo)], "logo.png", { type: "image/png" });
    const { request } = makeRequest(makeUploadFormData(file, { variant: "desktop", removeWhiteBg: true }));

    const response = await uploadPOST(request);
    const json = await jsonOf(response);
    const url = String(json.url ?? "");

    expect(response.status).toBe(200);
    expect(json.format).toBe("png");
    expect(Number(json.width)).toBeLessThanOrEqual(1600);
    expect(Number(json.height)).toBeLessThanOrEqual(760);
    expect(Number(json.sizeBytes)).toBeLessThanOrEqual(MAX_LOGO_OUTPUT_BYTES);
    expect(url).toMatch(/^\/banners\/uploads\/logo-desktop-\d+-[a-f0-9]{12}\.png$/);

    const storedPath = path.resolve(process.cwd(), "public", url.replace(/^\//, ""));
    const stored = await fs.readFile(storedPath);
    const metadata = await sharp(stored).metadata();
    expect(metadata.format).toBe("png");
    expect(metadata.hasAlpha).toBe(true);

    const { data, info } = await sharp(stored)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(info.channels).toBe(4);
    expect(data[3]).toBe(0);
    const center = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * 4;
    expect(data[center + 3]).toBeGreaterThan(0);
  });

  it("rejects inputs above the configured pixel limit inside the helper", async () => {
    const png = await makeLogoPng(100, 100);

    await expect(
      convertLogoToTransparentPng(png, { maxInputPixels: 1_000 }),
    ).rejects.toThrow();
  });

  it("downscales a noisy PNG until it fits a small output-byte budget", async () => {
    const noisy = await makeNoisyPng(600, 600);
    const budget = 40_000;

    const result = await convertLogoToTransparentPng(noisy, {
      maxWidth: 800,
      maxHeight: 800,
      maxOutputBytes: budget,
    });

    expect(result.buffer.length).toBeLessThanOrEqual(budget);
    expect(result.width).toBeLessThanOrEqual(800);
    expect(result.height).toBeLessThanOrEqual(800);
  }, 30_000);
});

describe("Client-side upload preflight", () => {
  it.each(ALLOWED_BANNER_UPLOAD_MIME_TYPES)("accepts allowed MIME %s under the size cap", (mimeType) => {
    expect(
      validateBannerUploadFile({ name: "banner", type: mimeType, size: MAX_BANNER_UPLOAD_BYTES }),
    ).toEqual({ ok: true });
  });

  it("rejects SVG, other MIME types, empty files, and oversized files before any request", () => {
    expect(validateBannerUploadFile({ name: "x.svg", type: "image/svg+xml", size: 100 }).ok).toBe(false);
    expect(validateBannerUploadFile({ name: "x.gif", type: "image/gif", size: 100 }).ok).toBe(false);
    expect(validateBannerUploadFile({ name: "x.png", type: "image/png", size: 0 }).ok).toBe(false);
    expect(
      validateBannerUploadFile({
        name: "x.png",
        type: "image/png",
        size: MAX_BANNER_UPLOAD_BYTES + 1,
      }).ok,
    ).toBe(false);
  });
});
