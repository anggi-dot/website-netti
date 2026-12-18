# PERFORMANCE BUDGET — website_netti

> Diperbarui: 2026-12-16. Target berasal dari `ARCHITECTURE.md`, `STYLE.md`, `OPERATIONS-SPEND-ALERTS.md`.

## Target
- **LCP mobile < 2,5 detik** (TECHNICAL-PLAN).
- **CLS ≈ 0**: animasi hanya `transform`/`opacity`; skeleton-to-content.
- Zero horizontal overflow di 375 / 768 / 1024 / 1440px.
- Interaksi terasa < 400ms (Doherty threshold) dengan feedback instan.

## Budget aset & cache
| Item | Anggaran / mekanisme |
|---|---|
| Upload banner desktop | Resize max **1600×760**, WebP quality 86 (Sharp) |
| Upload banner mobile | Resize max **900×600**, WebP quality 86 |
| Ukuran file upload | Maks **5 MB**, format JPG/PNG/WebP; maks 25 juta piksel |
| Logo (removeWhiteBg) | PNG transparan hasil `convertLogoToTransparentPng`, maks 1600×760 (desktop) / 900×600 (mobile), ≤2 MB |
| Gambar below-the-fold | `loading="lazy"` |
| Cache katalog | `max-age=15, stale-while-revalidate=30` (OPS) / revalidate 30 (TECH PLAN) |
| Font | Self-hosted `@fontsource/plus-jakarta-sans` (zero layout shift) |
| CSS | Global tokens satu file `globals.css` (±118 KB) — tanpa framework CSS berat |
| Ikon | `@phosphor-icons/react` (tree-shakeable) |

## Fakta yang perlu diperhatikan
- `next.config.ts`: `images.unoptimized: true` (optimasi Next Image mati); `remotePatterns` mengizinkan semua `https://**` → beban optimasi ada di Sharp saat upload.
- Aset statis `public/banners/hero-bundle.jpg` & `hero-skincare.jpg` ±450 KB masing-masing (fallback hero); kandidat kompresi bila tidak dipakai sebagai fallback.
- Belum ada pengukuran Lighthouse/bundle analyzer tercatat di repo.

## Cara verifikasi (rekomendasi)
`npm run build` lalu ukur ukuran route; Lighthouse mobile 375px; audit bucket Sharp; pastikan lazy-load gambar non-hero.
