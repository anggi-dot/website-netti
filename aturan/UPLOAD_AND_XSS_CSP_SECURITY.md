# UPLOAD, XSS & CSP SECURITY — website_netti

> Status: 🟡 Upload aman + header dasar ada; CSP penuh belum. Diperbarui: 2026-12-16.

## Upload gambar banner
- Auth admin + rate limit `admin_write`; hanya role admin.
- Validasi ukuran/tipe via `bannerUploadMetaSchema` (JPG/PNG/WebP, maks 5 MB).
- Verifikasi isi biner via Sharp metadata; `limitInputPixels: 25_000_000`; tolak selain JPG/PNG/WebP (`INVALID_IMAGE_CONTENT`).
- Re-encode ke WebP (quality 86) / PNG transparan → menghapus metadata & risiko polyglot; nama file acak; disimpan di `public/banners/uploads/`, path tidak berasal dari input.
- Header error generik; detail dicatat via `captureServerError` (redaksi).
- Risiko tersisa: file yatim (belum ada cleanup), filesystem persisten diperlukan.

## XSS / URL
- React melakukan escaping default; jangan memakai `dangerouslySetInnerHTML` untuk input pengguna/banner. (Cek `grep dangerouslySetInnerHTML` saat menambah fitur.)
- Sanitasi URL: `sanitizeClientHref`, `sanitizeImageUrl`, `resolveSafeRedirectTarget`, `sanitizePaymentRedirectUrl`; banner schema membatasi URL gambar/link.
- Schema studio: `ctaUrl` hanya path internal atau `https://`; modal CTA wajib path internal.
- JSON body parser menolak prototype pollution.

## CSP & header saat ini (`next.config.ts`)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Content-Security-Policy: frame-ancestors 'self'` (hanya directive ini)
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- Semua route `/(.*)`.

## Rekomendasi CSP penuh
Setelah audit aset: `default-src 'self'`; `script-src 'self'` (+ nonce bila perlu); `style-src 'self' 'unsafe-inline'` (atau nonce); `img-src 'self' data: https://<host-aset>`; `connect-src 'self' https://<host-BOS>`; `frame-src` untuk Midtrans Snap bila diperlukan; `frame-ancestors 'self'`; `base-uri 'none'`; `form-action 'self'`. Uji di report-only dulu.

## Aturan
- Semua upload baru harus divalidasi konten (magic bytes/Sharp) + batas ukuran + auth.
- Jangan menambah `unsafe-inline`/`unsafe-eval` tanpa kajian.
