import fs from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import type { WebsiteLayoutSection, WebsitePopupConfig } from "./types";

export const WEBSITE_SECTION_TYPES = [
  "HERO_BENTO",
  "TRIPLE_BANNERS",
  "SERVICE_STRIP",
  "FLASH_SALE",
  "CATEGORIES",
  "BRANDS",
  "EDITORIAL_SPOTLIGHT",
  "PRODUCT_SHELF",
  "CATEGORY_SHOWCASE",
  "ACCOUNT_MEMBER",
  "COMMUNITY_REFERRAL",
] as const;

export const WEBSITE_BG_THEMES = [
  "white",
  "blush-peach",
  "soft-lilac",
  "soft-rose",
  "cool-slate",
] as const;

export const studioSectionSchema = z.object({
  id: z.string().trim().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/),
  type: z.enum(WEBSITE_SECTION_TYPES),
  title: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(260).optional().default(""),
  badge: z.string().trim().max(48).optional().default(""),
  ctaLabel: z.string().trim().max(60).optional().default(""),
  ctaUrl: z
    .string()
    .trim()
    .max(200)
    .refine(
      (v) => v === "" || v.startsWith("/") || /^https:\/\//i.test(v),
      "URL harus path internal (/...) atau https://",
    )
    .optional()
    .default(""),
  filterCategory: z.string().trim().max(80).optional().default(""),
  filterBrand: z.string().trim().max(80).optional().default(""),
  onlyBundle: z.boolean().optional().default(false),
  onlyNew: z.boolean().optional().default(false),
  bgTheme: z.enum(WEBSITE_BG_THEMES).default("white"),
  isActive: z.boolean().default(true),
});

export const studioPopupSchema = z.object({
  floatingTabEnabled: z.boolean().default(true),
  floatingTabLabel: z.string().trim().min(1).max(40).default("Hemat di sini!"),
  floatingTabTitle: z.string().trim().min(1).max(90).default("Promo & Voucher Aktif Bunda"),
  floatingTabBody: z.string().trim().max(280).default(""),
  floatingTabVoucherCode: z
    .string()
    .trim()
    .max(32)
    .transform((s) => s.toUpperCase())
    .default("GRATISONGKIR"),
  welcomeModalEnabled: z.boolean().default(true),
  welcomeModalBadge: z.string().trim().max(60).default("Hi, ada promo untuk Bunda!"),
  welcomeModalTitle: z
    .string()
    .trim()
    .min(1)
    .max(110)
    .default("Voucher Belanja Pertama Khusus Akun Baru"),
  welcomeModalBody: z.string().trim().max(320).default(""),
  welcomeModalCtaLabel: z.string().trim().min(1).max(60).default("Daftar akun & ambil voucher"),
  welcomeModalCtaUrl: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v.startsWith("/") && !v.startsWith("//"), "CTA harus path internal (/...)")
    .default("/daftar"),
  welcomeModalVoucherCode: z
    .string()
    .trim()
    .max(32)
    .transform((s) => s.toUpperCase())
    .default("NETTIWEB10"),
});

export const studioConfigSchema = z.object({
  layoutSections: z.array(studioSectionSchema).min(1).max(24),
  popupConfig: studioPopupSchema,
  updatedAt: z.string().optional(),
});

export interface WebsiteStudioConfig {
  layoutSections: WebsiteLayoutSection[];
  popupConfig: WebsitePopupConfig;
  updatedAt: string;
}

export const DEFAULT_STUDIO_SECTIONS: WebsiteLayoutSection[] = [
  { id: "sec-hero", type: "HERO_BENTO", title: "Banner Utama", bgTheme: "white", isActive: true },
  {
    id: "sec-triple",
    type: "TRIPLE_BANNERS",
    title: "Promo Pilihan 3 Kolom",
    bgTheme: "white",
    isActive: true,
  },
  {
    id: "sec-service",
    type: "SERVICE_STRIP",
    title: "Layanan Unggulan",
    bgTheme: "white",
    isActive: true,
  },
  {
    id: "sec-new-arrivals",
    type: "PRODUCT_SHELF",
    title: "Baru Masuk & Terlaris di Netti",
    subtitle: "Pilihan skincare, mandi & kebutuhan si kecil yang paling sering diburu Bunda.",
    badge: "Baru!",
    ctaLabel: "Lihat semua",
    ctaUrl: "/katalog",
    onlyNew: true,
    bgTheme: "blush-peach",
    isActive: true,
  },
  {
    id: "sec-flash",
    type: "FLASH_SALE",
    title: "Strip Promo Aktif",
    bgTheme: "white",
    isActive: true,
  },
  {
    id: "sec-categories",
    type: "CATEGORIES",
    title: "Kategori Kebutuhan Bayi",
    bgTheme: "white",
    isActive: true,
  },
  {
    id: "sec-spotlight-gifting",
    type: "EDITORIAL_SPOTLIGHT",
    title: "Kado & Bundle Bunda",
    subtitle:
      "Paket perlengkapan perawatan bayi lebih hemat, praktis untuk harian maupun kado lahiran.",
    badge: "Pilihan kado",
    ctaLabel: "Lihat semua bundle",
    ctaUrl: "/katalog?bundle=true",
    onlyBundle: true,
    bgTheme: "soft-lilac",
    isActive: true,
  },
  {
    id: "sec-brands",
    type: "BRANDS",
    title: "Etalase Brand Resmi",
    bgTheme: "white",
    isActive: true,
  },
  {
    id: "sec-showcase",
    type: "CATEGORY_SHOWCASE",
    title: "Semua Koleksi untuk Si Kecil",
    bgTheme: "cool-slate",
    isActive: true,
  },
  {
    id: "sec-account-member",
    type: "ACCOUNT_MEMBER",
    title: "Akun Gratis & Member Bulanan",
    bgTheme: "soft-rose",
    isActive: true,
  },
  {
    id: "sec-community",
    type: "COMMUNITY_REFERRAL",
    title: "Komunitas & Mitra Bunda",
    bgTheme: "white",
    isActive: true,
  },
];

export const DEFAULT_STUDIO_POPUP: WebsitePopupConfig = {
  floatingTabEnabled: true,
  floatingTabLabel: "Hemat di sini!",
  floatingTabTitle: "Promo & Voucher Aktif Bunda",
  floatingTabBody:
    "Gunakan kode voucher resmi di bawah ini atau gabung Member Bulanan Netti Club untuk harga khusus di toko & online.",
  floatingTabVoucherCode: "GRATISONGKIR",
  welcomeModalEnabled: true,
  welcomeModalBadge: "Hi, ada promo untuk Bunda!",
  welcomeModalTitle: "Voucher Belanja Pertama Khusus Akun Baru",
  welcomeModalBody:
    "Daftar akun gratis dalam 10 detik pakai No. WhatsApp untuk menyimpan wishlist, lacak pesanan otomatis, dan langsung pakai voucher NETTIWEB10.",
  welcomeModalCtaLabel: "Daftar akun & ambil voucher",
  welcomeModalCtaUrl: "/daftar",
  welcomeModalVoucherCode: "NETTIWEB10",
};

const STUDIO_DATA_PATH = path.join(process.cwd(), "data", "website-studio-config.json");

export async function readStudioConfig(): Promise<WebsiteStudioConfig> {
  try {
    const raw = await fs.readFile(STUDIO_DATA_PATH, "utf8");
    const parsed = studioConfigSchema.parse(JSON.parse(raw));
    return {
      layoutSections: parsed.layoutSections,
      popupConfig: parsed.popupConfig,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return {
      layoutSections: DEFAULT_STUDIO_SECTIONS.map((s) => ({ ...s })),
      popupConfig: { ...DEFAULT_STUDIO_POPUP },
      updatedAt: new Date().toISOString(),
    };
  }
}

export async function writeStudioConfig(input: unknown): Promise<WebsiteStudioConfig> {
  const validated = studioConfigSchema.parse(input);
  const next: WebsiteStudioConfig = {
    layoutSections: validated.layoutSections,
    popupConfig: validated.popupConfig,
    updatedAt: new Date().toISOString(),
  };

  await fs.mkdir(path.dirname(STUDIO_DATA_PATH), { recursive: true });
  const tmpPath = `${STUDIO_DATA_PATH}.tmp.${Date.now()}`;
  await fs.writeFile(tmpPath, JSON.stringify(next, null, 2), "utf8");
  await fs.rename(tmpPath, STUDIO_DATA_PATH);
  return next;
}
