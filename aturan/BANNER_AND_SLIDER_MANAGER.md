# BANNER & SLIDER MANAGER — website_netti

> Status: ✅ Banner CMS ada di repo (`src/lib/banner-schema.ts`, `src/app/api/admin/website/banners/**`, `src/components/admin/BannerCmsClient.tsx`).

## Slot banner (`WEBSITE_BANNER_POSITIONS`)
| Posisi | Rekomendasi desktop | Rekomendasi mobile |
|---|---|---|
| `HERO_SLIDER` | 1440×560 | 900×520 |
| `HERO_SIDE_TOP` | 640×310 | 640×310 |
| `HERO_SIDE_BOTTOM` | 640×310 | 640×310 |
| `TRIPLE_ROW` | 720×340 | 720×340 |
| `FLASH_SALE_STRIP` | 1440×220 | 900×280 |
| `BOTTOM_COMMUNITY` | 1440×340 | 900×420 |

## Skema banner (Zod, strict)
`title` 2–140, `subtitle` ≤260, `ctaLabel` ≤48, `position` enum, `imageUrlDesktop`/`imageUrlMobile` (wajib, path lokal atau URL HTTPS; HTTP hanya localhost/127.0.0.1), `linkUrl` (path lokal atau http/https), `linkType` enum `INTERNAL|EXTERNAL|CATEGORY|PRODUCT`, `isActive`, `sortOrder` 0–999, `startDate`/`endDate` (end ≥ start).
- Patch partial schema juga ketat (`websiteBannerPatchSchema`).
- Tampil hanya bila `isActive = true` dan dalam rentang tanggal (`isBannerInSchedule`); jika kosong → fallback aset lokal WebP (`/banners/hero-skincare.webp`, `/banners/hero-bundle.webp`).
- Live shopping banner terpisah: hanya tampil bila diaktifkan dari BOS.

## Alur admin
- Data banner disimpan/diambil lewat BOS (`fetchAdminBanners`, `createAdminBanner`, `updateAdminBanner`, `deleteAdminBanner`).
- UI `BannerCmsClient`: form, upload gambar, urutan `sortOrder` via drag-and-drop **dengan tombol keyboard ↑/↓**, jadwal tayang, aktif/nonaktif.
- Upload: `POST /api/admin/website/banners/upload` (multipart `file`, `variant=desktop|mobile`, `removeWhiteBg`)—lihat `MEDIA_ASSET_OPTIMIZATION.md`.

## Aturan
- Jangan pernah render HTML mentah dari banner; semua URL divalidasi.
- Jangan menambah posisi tanpa memperbarui `WEBSITE_BANNER_POSITIONS`, meta rekomendasi, UI admin, dan konsumen beranda.
- Setiap perubahan skema banner → catat di log + update `API_CONTRACTS.md`.
