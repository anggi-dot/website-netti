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
- 3 error saat ini:
  1. `src/app/api/admin/website/studio/route.ts:59` — `captureServerError("admin_studio_put", err)` harus satu objek `{ area: "admin_studio_put", err, ... }` (cek signature `error-tracker.ts`).
  2. `src/lib/studio-store.test.ts` — `DEFAULT_STUDIO_CONFIG` tidak ada.
  3. `welcomeCtaUrl` → `welcomeModalCtaUrl`.
- Vitest `spawn EPERM` → tambah `--pool=threads --no-file-parallelism`.

## 5. Lingkungan Windows/sandbox
- `SetNamedSecurityInfoW failed (Win32 5): grantWrite(...)` → kegagalan sandbox ACL; diperlukan akses penuh atau perbaiki ACL workspace.
- PowerShell ConstrainedLanguage error `Cannot create type` → gunakan cmdlet inti; hindari .NET static call.

## 6. Prinsip debugging
- Jangan log secret; pakai `captureServerError` (redaksi PII).
- Reproduksi dengan env minimal; cek `git status` sebelum/sesudah.
- Jangan mengklaim selesai sebelum verifikasi; catat di log.
