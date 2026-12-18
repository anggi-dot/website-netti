# PERFORMANCE BUDGET — website_netti

> Diperbarui: 2026-12-19. Target berasal dari `ARCHITECTURE.md`, `STYLE.md`, `OPERATIONS-SPEND-ALERTS.md`.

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
| Gambar below-the-fold | `loading="lazy"`, `decoding="async"`; hero utama/LCP `eager` + `fetchPriority="high"`; hero side banner lazy |
| Fallback hero | WebP: `hero-skincare.webp` ±18 KB, `hero-bundle.webp` ±21 KB (sebelumnya JPG ±450 KB masing-masing) |
| Cache katalog | HTTP `max-age=15, stale-while-revalidate=30`; `bos-client` TTL + in-flight dedupe per filter 15 detik; Next fetch `revalidate: 15` |
| Font | Self-hosted `@fontsource/plus-jakarta-sans` (zero layout shift) |
| CSS | Global tokens satu file `globals.css` (±118 KB) — tanpa framework CSS berat |
| Ikon | `@phosphor-icons/react` (tree-shakeable) |

## Fakta yang perlu diperhatikan
- `next.config.ts`: `images.unoptimized: true` dipertahankan karena gambar produk/banner dinamis BOS masih `<img>`; logo lokal (header/footer) sudah memakai `next/image` dengan dimensi eksplisit dan `sizes`, sementara gambar dinamis memakai `width`/`height`/`sizes`/`loading="lazy"` (hero LCP `eager` + `fetchPriority="high"`). Wildcard `remotePatterns https://**` dihapus.
- Aset statis `hero-bundle.jpg` & `hero-skincare.jpg` (masing-masing ±450 KB) dipertahankan untuk kompatibilitas URL lama di data BOS, tetapi default UI sekarang memakai WebP ±18–21 KB.
- `BrandSplashLoader` overlay 820ms dihapus; `@tanstack/react-query` dipindah ke `AdminQueryProvider` khusus CMS Banner; animasi `.header-logo-morph` hanya `transform`/`opacity`.
- `npm run build` sukses di Fase 4/5 (Next.js 16.5.1, 32 halaman); audit ukuran chunk/route Fase 6 dicatat di `log/PERUBAHAN.md`; belum ada pengukuran Lighthouse/RUM.

## Cara verifikasi (rekomendasi)
`npm run build` lalu ukur ukuran route; Lighthouse mobile 375px; audit bucket Sharp; pastikan lazy-load gambar non-hero.
