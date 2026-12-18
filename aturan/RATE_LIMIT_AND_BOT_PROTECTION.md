# RATE LIMIT & BOT PROTECTION — website_netti

> Status: ✅ Rate limit terpasang (`src/lib/rate-limit.ts`); belum ada CAPTCHA/anti-bot khusus. Diperbarui: 2026-12-16.

## Bucket & kebijakan
| Bucket | Maks / jendela | Digunakan di |
|---|---|---|
| `checkout` | 10 / 60s | POST orders |
| `order_track` | 15 / 60s | GET orders/[orderNo] |
| `shipping_quote` | 30 / 60s | POST shipping/quote |
| `voucher_validate` | 20 / 60s | POST voucher/validate |
| `referral_track` | 25 / 60s | POST referral/track |
| `legal_register` | 10 / 60s | pendaftaran/legal |
| `marketing_unsubscribe` | 10 / 60s | unsubscribe |
| `admin_auth` | 8 / 60s | login admin |
| `admin_write` | 30 / 60s | admin tulis/upload |
| `payment_simulate` | 10 / 60s | simulator pembayaran |

## Mekanisme
- Upstash Redis (sliding window, prefix `netti:rl:<bucket>`) bila `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` diset.
- **Failover**: jika Upstash tidak diset atau error jaringan → limiter memory berbatas (maks 5000 key) — **per instance**, bukan global.
- Identitas klien: `getSafeClientIdentity` — hanya baca `X-Forwarded-For` bila `TRUST_PROXY_HEADERS=true` atau header platform (Vercel/Cloudflare); ambil hop dari kanan sejumlah `TRUSTED_PROXY_HOPS` (1–5, default 1); fallback hash UA + Accept-Language. Menolak mempercayai entri paling kiri.
- Respons 429 menyertakan `Retry-After` dan kode `RATE_LIMITED`.

## Keterbatasan
- Tidak ada CAPTCHA/turnstile, fingerprinting bot, atau allowlist/denylist IP.
- Limiter memory tidak shared antar-instance; produksi wajib Upstash.
- Login admin & endpoint publik rentan credential stuffing/abuse tanpa proteksi tambahan.

## Rekomendasi
1. Konfigurasikan Upstash + alert kuota 70%/90%.
2. Set `TRUST_PROXY_HEADERS=true` dan `TRUSTED_PROXY_HOPS` sesuai jumlah proxy/CDN.
3. Pertimbangkan CAPTCHA pada form pendaftaran/login bila ada abuse.
4. Uji beban & verifikasi bucket tidak memblokir pembeli sah.
5. Perubahan limit harus disertai alasan & catat di log.
