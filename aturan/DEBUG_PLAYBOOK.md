# DEBUG PLAYBOOK — website_netti

> Diperbarui: 2026-12-19. Panduan diagnosis cepat berdasarkan kode aktual.

## 1. Error koneksi BOS
| Gejala | Penyebab umum | Tindakan |
|---|---|---|
| 503 `NOT_CONFIGURED` | `NETTI_BOS_API_URL`/`API_KEY` kosong atau placeholder; HMAC secret kosong saat POST | Isi `.env.local`; jangan pakai placeholder |
| 503 `UNREACHABLE` | BOS mati / timeout / jaringan | Cek BOS di port 3000; naikkan `NETTI_BOS_TIMEOUT_MS` |
| `HTTP_ERROR` status 4xx/5xx | BOS menolak request | Baca message dari BOS; cek signature & endpoint |
| Data katalog tidak muncul | Katalog kosong / error BOS | Halaman menampilkan status jujur; periksa log server |

## 2. Checkout/pembayaran
- `RATE_LIMITED` berlebihan → cek `TRUST_PROXY_HEADERS`/`TRUSTED_PROXY_HOPS`; hindari semua klien terbaca satu IP.
- `SANDBOX_DISABLED` (403) → simulator hanya untuk `NODE_ENV != production` dan `MIDTRANS_MODE=sandbox`.
- `VALIDATION_ERROR` → lihat pesan pertama Zod; WA format `08...`/`+628...`; PICKUP wajib `cost=0`.
- Order ganda → pastikan `requestId` sama dipakai ulang dan `X-Idempotency-Key` diteruskan.

## 3. Admin/CMS
- 401 `UNAUTHORIZED` → secret salah / cookie `netti_admin_session` kedaluwarsa (TTL 8 jam) / `WEBSITE_ADMIN_API_SECRET` belum diset (fail-closed di semua mode).
- Login gagal 429 → rate limit `admin_auth` 8/60s; 503 `AUTH_NOT_CONFIGURED` → `WEBSITE_ADMIN_API_SECRET` belum diset.
- Upload gagal → cek tipe (JPG/PNG/WebP, tanpa SVG), maks 5 MB, `PAYLOAD_TOO_LARGE` (Content-Length/file), `INVALID_MULTIPART`, `INVALID_IMAGE_CONTENT`, `IMAGE_TOO_LARGE` (>25 MP), auth (secret wajib), rate limit `admin_write`.
- Studio gagal simpan → `VALIDATION_ERROR` dari Zod (URL CTA harus internal, section 1–24).

## 4. Typecheck & test
- Baseline sudah hijau per Fase 4/5: `npm run design:lint`, `npm run lint`, `npm run typecheck`, `npx vitest run --pool=threads` (13 file/69 test), `npm run build`, `npm run test:e2e` (6 test).
- Error tsc baru → baca pesan `tsc --noEmit`; pastikan `captureServerError` memakai satu objek `{ area, error, ... }`. Test studio memakai `DEFAULT_STUDIO_SECTIONS`/`DEFAULT_STUDIO_POPUP` dan `welcomeModalCtaUrl`.
- `npm run test:e2e` gagal start → pastikan `npm run build` sudah dijalankan, port 3001/3100 bebas, dan mock BOS lokal (`e2e/mock-bos-server.mjs`) berjalan.
- Cleanup banner yatim best-effort (`src/lib/banner-asset-cleanup.ts`); jika BOS list gagal setelah mutasi, file upload dibiarkan untuk cleanup berikutnya (aksi admin tetap sukses).
- Vitest `spawn EPERM` → tambah `--pool=threads --no-file-parallelism`.

## 5. Lingkungan Windows/sandbox
- `SetNamedSecurityInfoW failed (Win32 5): grantWrite(...)` → kegagalan sandbox ACL; diperlukan akses penuh atau perbaiki ACL workspace.
- PowerShell ConstrainedLanguage error `Cannot create type` → gunakan cmdlet inti; hindari .NET static call.

## 6. Prinsip debugging
- Jangan log secret; pakai `captureServerError` (redaksi PII).
- Reproduksi dengan env minimal; cek `git status` sebelum/sesudah.
- Jangan mengklaim selesai sebelum verifikasi; catat di log.
