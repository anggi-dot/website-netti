# ENVIRONMENT MATRIX — website_netti

> Diperbarui: 2026-12-19. Daftar variabel dari pemindaian `process.env` di `src`. `.env.example` sudah diselaraskan untuk semua variabel yang dipakai kode.

## Server-only
| Variabel | Wajib? | Fungsi | Ada di .env.example? |
|---|---|---|---|
| `NETTI_BOS_API_URL` | Ya | Base URL BOS | ✅ |
| `NETTI_BOS_API_KEY` | Ya | Header `X-Storefront-Key`; placeholder ditolak | ✅ |
| `NETTI_BOS_HMAC_SECRET` | Ya untuk POST/PATCH | HMAC signature; placeholder ditolak | ✅ |
| `NETTI_BOS_TIMEOUT_MS` | Tidak | Override timeout fetch (min 1000ms) | ✅ |
| `MIDTRANS_MODE` | Sandbox E2E | `sandbox` mengaktifkan simulator | ✅ |
| `MIDTRANS_SERVER_KEY` | Ya untuk pembayaran | Kunci server Midtrans (jangan di klien) | ✅ |
| `WEBSITE_ADMIN_API_SECRET` | Ya untuk admin (semua mode) | Secret login admin & signing cookie; fail-closed bila kosong | ✅ |
| `REQUIRE_ADMIN_AUTH` | Tidak | Tidak lagi mengubah guard; admin selalu fail-closed tanpa secret | ✅ (deprecated) |
| `UPSTASH_REDIS_REST_URL` | Tidak | Rate limit terdistribusi | ✅ |
| `UPSTASH_REDIS_REST_TOKEN` | Tidak | Token Upstash | ✅ |
| `TRUST_PROXY_HEADERS` | Tidak | `true` percaya header proxy (wajib di belakang proxy) | ✅ |
| `TRUSTED_PROXY_HOPS` | Tidak | Jumlah hop proxy 1–5 (default 1) | ✅ |
| `ERROR_TRACKING_WEBHOOK_URL` | Tidak | Webhook HTTPS error tracker (timeout 2s) | ✅ |
| `NODE_ENV` | Runtime | Menentukan production (timeout, simulator, cookie Secure) | — |

## Publik (`NEXT_PUBLIC_`, aman diekspos)
| Variabel | Fungsi |
|---|---|
| `NEXT_PUBLIC_STORE_NAME`, `NEXT_PUBLIC_STORE_SLOGAN`, `NEXT_PUBLIC_STORE_BRAND_NAME` | Identitas toko |
| `NEXT_PUBLIC_STORE_WHATSAPP`, `NEXT_PUBLIC_STORE_PHONE`, `NEXT_PUBLIC_STORE_EMAIL` | Kontak |
| `NEXT_PUBLIC_STORE_ADDRESS`, `NEXT_PUBLIC_STORE_CITY`, `NEXT_PUBLIC_STORE_DOMAIN` | Alamat/domain |
| `NEXT_PUBLIC_STORE_HOURS`, `NEXT_PUBLIC_STORE_PICKUP_HOURS`, `NEXT_PUBLIC_STORE_INSTANT_CUTOFF` | Jam operasional/pickup/cutoff instan |
| `NEXT_PUBLIC_LEGAL_ENTITY_NAME`, `NEXT_PUBLIC_LEGAL_NIB`, `NEXT_PUBLIC_DPO_EMAIL` | Identitas legal & DPO |
| `NEXT_PUBLIC_MEMBER_MONTHLY_PRICE_RP` | Harga member bulanan (default 29000) |

## File & prioritas
- Next.js memuat `.env.local` lebih tinggi dari `.env`; hanya `.env.example` yang dilacak git.
- `.env.local` (lokal, berisi konfigurasi nyata + Midtrans) dipertahankan; `.env` placeholder lama sudah dihapus 2026-12-16.
- Jangan pernah menaruh secret server di `NEXT_PUBLIC_`.

## Aturan
Tambahkan variabel baru ke tabel ini dan ke `.env.example` (tanpa nilai rahasia). Nilai rahasia tidak pernah ditulis di dokumen/log.
