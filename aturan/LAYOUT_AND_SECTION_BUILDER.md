# LAYOUT & SECTION BUILDER (Website Studio) — website_netti

> Status: ✅ Implementasi ada (`src/lib/studio-store.ts`, `/admin/website/studio`, `/api/admin/website/studio`). Test `studio-store.test.ts` sudah hijau (5 test).

## Skema (`studioConfigSchema`)
- `layoutSections`: array 1–24 `studioSectionSchema`.
- `popupConfig`: `studioPopupSchema`.
- `updatedAt` opsional (diisi server saat simpan).

### Section
`{ id (1–64, ^[a-zA-Z0-9_-]+$), type, title 1–120, subtitle? ≤260, badge? ≤48, ctaLabel? ≤60, ctaUrl? (kosong / path internal "/..." tanpa prefix "//" / https://), filterCategory? ≤80, filterBrand? ≤80, onlyBundle?, onlyNew?, bgTheme, isActive }`.

Tipe section (`WEBSITE_SECTION_TYPES`): `HERO_BENTO`, `TRIPLE_BANNERS`, `SERVICE_STRIP`, `FLASH_SALE`, `CATEGORIES`, `BRANDS`, `EDITORIAL_SPOTLIGHT`, `PRODUCT_SHELF`, `CATEGORY_SHOWCASE`, `ACCOUNT_MEMBER`, `COMMUNITY_REFERRAL`.

Tema latar (`WEBSITE_BG_THEMES`): `white`, `blush-peach`, `soft-lilac`, `soft-rose`, `cool-slate`.

### Popup
- Floating tab: enabled, label ≤40, title ≤90, body ≤280, voucher code (≤32, uppercase, default kosong — hanya tampil bila diisi dari BOS/Studio).
- Welcome modal: enabled, badge ≤60, title ≤110, body ≤320, CTA label ≤60, CTA URL (wajib path internal `/...` dan menolak `//...`, default `/daftar`), voucher code (default kosong).

## Penyimpanan & alur
- Config lokal di `data/website-studio-config.json` (di luar git). `readStudioConfig` fallback ke default (`DEFAULT_STUDIO_SECTIONS` + `DEFAULT_STUDIO_POPUP`) jika file tidak ada/rusak.
- `writeStudioConfig`: validasi Zod → tulis ke `<path>.tmp.<timestamp>` → `rename` atomik.
- `PUT /api/admin/website/studio`: auth admin + rate limit `admin_write` + `revalidatePath("/")`; respons `{ config }`.
- Beranda membaca config via `readStudioConfig()`.

## Catatan/utang
- `studio-store.test.ts` memakai `DEFAULT_STUDIO_SECTIONS`/`DEFAULT_STUDIO_POPUP` dan menguji penolakan URL protocol-relative; pertahankan sinkron dengan skema.
- File JSON lokal tidak cocok untuk deployment multi-instance/serverless tanpa volume bersama.
- Tidak ada versi/riwayat config; pertimbangkan backup/audit.

## Aturan
- Jangan menambah tipe section tanpa memperbarui UI studio, renderer beranda, pengujian, dan dokumen.
- Pertahankan validasi URL (hanya path internal/https) dan batas jumlah section.
