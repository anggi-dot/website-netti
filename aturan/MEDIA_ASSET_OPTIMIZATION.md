# MEDIA ASSET OPTIMIZATION — website_netti

> Status: ✅ Upload banner memakai Sharp; optimasi Next Image dimatikan (`unoptimized: true`). Diperbarui 2026-12-19.

## Upload banner (`src/app/api/admin/website/banners/upload/route.ts`)
- Auth admin (`verifyAdminRequest`) + rate limit `admin_write`.
- Multipart `file`, `variant` (`desktop`/`mobile`), `removeWhiteBg` (`true`).
- Meta divalidasi `bannerUploadMetaSchema` (format JPG/PNG/WebP, maks 5 MB). `Content-Length` request > 5 MB + 512 KB overhead ditolak 413 sebelum `request.formData()`; parsing multipart gagal → 400 `INVALID_MULTIPART` tanpa stack trace.
- Verifikasi isi asli via `sharp().metadata()` + batas `limitInputPixels: 25_000_000` (anti pixel bomb / MIME spoofing).
- Proses: auto-rotate (EXIF), resize **fit inside** tanpa enlarging: desktop max **1600×760**, mobile max **900×600**; encode **WebP quality 86, effort 4**; strip metadata (default Sharp).
- `removeWhiteBg=true`: `convertLogoToTransparentPng` → PNG transparan (nama `logo-<variant>-<timestamp>-<random>.png`); input dibatasi 25 MP, output maks 1600×760 (desktop) / 900×600 (mobile) dan ≤2 MB (resize + kompresi/palette fallback).
- Nama file acak: `banner-<variant>-<timestamp>-<6 byte hex>.webp` disimpan di `public/banners/uploads/`.
- Respons: `{ url, width, height, sizeBytes, format }`.
- Error: `FILE_REQUIRED`, `INVALID_IMAGE_CONTENT`, `IMAGE_TOO_LARGE`, `VALIDATION_ERROR`, `PAYLOAD_TOO_LARGE`, `INVALID_MULTIPART`, `UPLOAD_ERROR`.

## Aset statis & konfigurasi
- Next config: `images.unoptimized: true`; `remotePatterns` hanya local BOS 127.0.0.1/localhost:3000 `/storefront-assets/**`. Logo lokal header/footer memakai `next/image`; gambar produk/banner dinamis BOS tetap `<img>` dengan `width`/`height`/`sizes`/`loading="lazy"` (hero LCP `eager` + `fetchPriority="high"`).
- Fallback hero: `public/banners/hero-skincare.webp` (±18 KB, dari JPG ±452 KB) dan `public/banners/hero-bundle.webp` (±21 KB, dari JPG ±444 KB). File JPG lama dipertahankan sementara untuk URL lama di data BOS, tetapi default UI memakai WebP.
- Logo brand PNG 60–96 KB, ikon 192/512, favicon, produk SVG kecil.
- Gambar below-the-fold wajib `loading="lazy"` (OPS).
- Font self-hosted; tanpa library CSS berat.

## Yang belum ada / catatan
- Pembersihan file yatim `public/banners/uploads` dilakukan saat PATCH/DELETE banner (`src/lib/banner-asset-cleanup.ts`): hanya path terverifikasi di dalam uploads, bukan fallback `hero-*`, dan tidak dipakai banner lain. Jika BOS gagal list setelah mutasi, file dibiarkan untuk cleanup berikutnya (tidak menggagalkan aksi admin).
- Upload lokal butuh filesystem persisten (bukan serverless read-only).
- Belum ada laporan ukuran bundle / audit Lighthouse.

## Aturan
- Semua upload baru wajib melalui Sharp + validasi; jangan menerima file mentah dari klien.
- Jangan menaikkan batas piksel/ukuran tanpa alasan keamanan.


## Ikon & favicon (diperbarui 2026-12-16)
- Sumber: potongan mark (ibu–anak) dari logo resmi `public/brand/netti-logo-rect.png` (latar transparan, garis pink).
- **Favicon/ikon tab** (`src/app/favicon.ico` 16/32/48, `src/app/icon.png` 512, `public/favicon-32x32.png`) memakai **lingkaran putih** sebagai latar (luar lingkaran transparan) agar logo pink terlihat jelas — tanpa lingkaran pink.
- **Apple touch & PWA** (`src/app/apple-icon.png`, `public/apple-touch-icon.png`, `public/icons/icon-192.png`, `public/icons/icon-512.png`) memakai latar **putih opak** (disarankan iOS/Android) — juga tanpa lingkaran pink.
- Jika logo brand berubah, regenerasi semua ikon dari sumber yang sama; jangan memakai latar lingkaran pink lagi.
