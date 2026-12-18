import { z } from "zod";

export const WEBSITE_BANNER_POSITIONS = [
  "HERO_SLIDER",
  "HERO_SIDE_TOP",
  "HERO_SIDE_BOTTOM",
  "TRIPLE_ROW",
  "FLASH_SALE_STRIP",
  "BOTTOM_COMMUNITY",
] as const;

export type WebsiteBannerPosition = (typeof WEBSITE_BANNER_POSITIONS)[number];

export const WEBSITE_BANNER_LINK_TYPES = [
  "INTERNAL",
  "EXTERNAL",
  "CATEGORY",
  "PRODUCT",
] as const;

export type WebsiteBannerLinkType = (typeof WEBSITE_BANNER_LINK_TYPES)[number];

export interface WebsiteBannerDto {
  id: string;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  position: WebsiteBannerPosition;
  imageUrlDesktop: string;
  imageUrlMobile: string;
  linkUrl: string;
  linkType: WebsiteBannerLinkType;
  isActive: boolean;
  sortOrder: number;
  startDate: string | null;
  endDate: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const BANNER_POSITION_META: Record<
  WebsiteBannerPosition,
  {
    label: string;
    shortLabel: string;
    recommendedDesktop: string;
    recommendedMobile: string;
    description: string;
  }
> = {
  HERO_SLIDER: {
    label: "Hero Slider Utama",
    shortLabel: "Hero Slider",
    recommendedDesktop: "1440×560 px (16:6)",
    recommendedMobile: "900×520 px",
    description: "Carousel utama di bagian atas beranda (kiri di desktop, penuh di mobile).",
  },
  HERO_SIDE_TOP: {
    label: "Hero Samping Atas",
    shortLabel: "Side Atas",
    recommendedDesktop: "640×310 px",
    recommendedMobile: "640×310 px",
    description: "Banner promo kanan atas sejajar Hero Slider di desktop, swipeable di mobile.",
  },
  HERO_SIDE_BOTTOM: {
    label: "Hero Samping Bawah",
    shortLabel: "Side Bawah",
    recommendedDesktop: "640×310 px",
    recommendedMobile: "640×310 px",
    description: "Banner promo kanan bawah sejajar Hero Slider di desktop, swipeable di mobile.",
  },
  TRIPLE_ROW: {
    label: "Baris Promo 3 Kolom",
    shortLabel: "Triple Row",
    recommendedDesktop: "720×340 px",
    recommendedMobile: "720×340 px",
    description: "3 banner promo sejajar di bawah hero (geser horizontal rapi di mobile).",
  },
  FLASH_SALE_STRIP: {
    label: "Strip Promo & Flash Sale",
    shortLabel: "Promo Strip",
    recommendedDesktop: "1440×220 px",
    recommendedMobile: "900×280 px",
    description: "Strip kampanye promo dengan aksen soft rose OKLCH dan angka tabular.",
  },
  BOTTOM_COMMUNITY: {
    label: "Banner Komunitas & Mitra",
    shortLabel: "Komunitas",
    recommendedDesktop: "1440×340 px",
    recommendedMobile: "900×420 px",
    description: "Banner ajakan komunitas Bunda & program Mitra Referral (?ref=alias) di bagian bawah.",
  },
};

function isSafeLinkUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function isSafeImageSrc(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const u = new URL(trimmed);
    if (u.protocol === "https:") return true;
    return u.protocol === "http:" && (u.hostname === "127.0.0.1" || u.hostname === "localhost");
  } catch {
    return false;
  }
}

export const websiteBannerFormSchema = z
  .object({
    title: z.string().trim().min(2, "Judul banner minimal 2 karakter").max(140, "Maksimal 140 karakter"),
    subtitle: z.string().trim().max(260, "Maksimal 260 karakter"),
    ctaLabel: z.string().trim().max(48, "Maksimal 48 karakter"),
    position: z.enum(WEBSITE_BANNER_POSITIONS),
    imageUrlDesktop: z
      .string()
      .trim()
      .min(1, "Gambar desktop wajib diunggah atau diisi URL")
      .max(500)
      .refine(isSafeImageSrc, "URL gambar desktop harus path lokal (/...) atau HTTPS yang valid"),
    imageUrlMobile: z
      .string()
      .trim()
      .min(1, "Gambar mobile wajib diunggah atau diisi URL")
      .max(500)
      .refine(isSafeImageSrc, "URL gambar mobile harus path lokal (/...) atau HTTPS yang valid"),
    linkUrl: z
      .string()
      .trim()
      .min(1, "Tautan tujuan wajib diisi")
      .max(500)
      .refine(isSafeLinkUrl, "URL tujuan harus path lokal (/...) atau HTTP(S) yang valid"),
    linkType: z.enum(WEBSITE_BANNER_LINK_TYPES),
    isActive: z.boolean(),
    sortOrder: z.number().int().min(0, "Urutan minimal 0").max(999, "Urutan maksimal 999"),
    startDate: z.string().max(40),
    endDate: z.string().max(40),
  })
  .strict()
  .refine(
    (data) => {
      if (!data.startDate || !data.endDate) return true;
      return new Date(data.endDate).getTime() >= new Date(data.startDate).getTime();
    },
    { message: "Tanggal selesai harus sama atau setelah tanggal mulai", path: ["endDate"] },
  );

export const websiteBannerPatchSchema = z
  .object({
    title: z.string().trim().min(2).max(140).optional(),
    subtitle: z.string().trim().max(260).nullable().optional(),
    ctaLabel: z.string().trim().max(48).nullable().optional(),
    position: z.enum(WEBSITE_BANNER_POSITIONS).optional(),
    imageUrlDesktop: z.string().trim().min(1).max(500).refine(isSafeImageSrc, "URL gambar desktop tidak valid").optional(),
    imageUrlMobile: z.string().trim().min(1).max(500).refine(isSafeImageSrc, "URL gambar mobile tidak valid").optional(),
    linkUrl: z.string().trim().min(1).max(500).refine(isSafeLinkUrl, "URL tujuan tidak valid").optional(),
    linkType: z.enum(WEBSITE_BANNER_LINK_TYPES).optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(999).optional(),
    startDate: z.string().max(40).nullable().optional(),
    endDate: z.string().max(40).nullable().optional(),
  })
  .strict();

export type WebsiteBannerFormValues = z.infer<typeof websiteBannerFormSchema>;

export const ALLOWED_BANNER_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_BANNER_UPLOAD_BYTES = 5 * 1024 * 1024;
// Give multipart boundaries/fields a small, explicit allowance above the 5 MB file cap.
export const MAX_BANNER_UPLOAD_REQUEST_BYTES = MAX_BANNER_UPLOAD_BYTES + 512 * 1024;
export const MAX_BANNER_UPLOAD_PIXELS = 25_000_000;

export const bannerUploadMetaSchema = z.object({
  variant: z.enum(["desktop", "mobile"]),
  mimeType: z.enum(ALLOWED_BANNER_UPLOAD_MIME_TYPES),
  sizeBytes: z
    .number()
    .int()
    .min(1, "File gambar kosong")
    .max(MAX_BANNER_UPLOAD_BYTES, "Ukuran maksimal 5 MB"),
});

export function isBannerInSchedule(banner: WebsiteBannerDto, now = new Date()): boolean {
  if (!banner.isActive) return false;
  if (banner.startDate) {
    const start = new Date(banner.startDate);
    if (!Number.isNaN(start.getTime()) && now < start) return false;
  }
  if (banner.endDate) {
    const end = new Date(banner.endDate);
    if (!Number.isNaN(end.getTime()) && now > end) return false;
  }
  return true;
}
