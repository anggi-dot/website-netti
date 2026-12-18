# API CONTRACTS — website_netti

> Diperbarui: 2026-12-16. Semua endpoint BFF berada di `src/app/api/**`.

## 1. Endpoint BFF storefront (`/api/storefront/*`)
| Method & Path | Fungsi | Rate limit | Catatan |
|---|---|---|---|
| GET `/catalog` | Ambil katalog | — | Diteruskan ke BOS; cache/dedupe per filter 15 detik di `bos-client` |
| GET `/products/[code]` | Detail produk | — | DTO zero-HPP |
| POST `/shipping/quote` | Tarif ongkir | `shipping_quote` 30/60s | Input divalidasi |
| POST `/orders` | Buat pesanan | `checkout` 10/60s | Body maks 32 KB; schema ketat; idempoten |
| GET `/orders/[orderNo]` | Lacak pesanan | `order_track` 15/60s | Nomor order + 4 digit terakhir WA |
| POST `/voucher/validate` | Validasi voucher | `voucher_validate` 20/60s | Body maks 4 KB; cek ke katalog BOS |
| POST `/referral/track` | Catat klik referral | `referral_track` 25/60s | Set cookie `netti_ref_verified` 14 hari (HttpOnly, SameSite=Lax) |
| POST `/legal-acceptances` | Daftar akun / unsubscribe / persetujuan legal | `legal_register`/`marketing_unsubscribe` 10/60s | Maks 16 KB; kirim ke BOS |
| POST `/payments/simulate` | Simulasi webhook Midtrans (sandbox) | `payment_simulate` 10/60s | 403 bila production atau `MIDTRANS_MODE != sandbox` |
| POST `/client-error` | Lacak error klien | — | Redaksi PII |

## 2. Endpoint BFF admin (`/api/admin/*`)
| Method & Path | Fungsi | Auth |
|---|---|---|
| GET/POST `/auth/session` | Cek sesi / login admin (body `secret`, `next`, `returnTo`) | Rate limit `admin_auth` 8/60s; cookie `netti_admin_session` |
| GET/PUT `/website/studio` | Baca/simpan config layout & popup | `verifyAdminRequest`; tulis kena `admin_write` 30/60s |
| GET/POST `/website/banners` | Daftar/buat banner | `verifyAdminRequest` |
| GET/PATCH/DELETE `/website/banners/[id]` | Detail/ubah/hapus banner | `verifyAdminRequest` |
| POST `/website/banners/upload` | Upload gambar (multipart) | `verifyAdminRequest` + `admin_write`; Sharp → WebP |

## 3. Autentikasi ke BOS (dari `src/lib/bos-client.ts`)
- Header wajib: `X-Storefront-Key: <NETTI_BOS_API_KEY>`.
- Untuk POST/PATCH: `X-Storefront-Timestamp` (Unix detik) + `X-Storefront-Signature` = hex HMAC-SHA256(secret, `${timestamp}.${rawBody}`).
- Idempotensi: `X-Idempotency-Key`.
- Timeout: 9000ms production / 15000ms lain (override `NETTI_BOS_TIMEOUT_MS`, min 1000ms).
- Error dipetakan ke `BosConnectorError`: `NOT_CONFIGURED` (503), `UNREACHABLE` (503), `HTTP_ERROR` (status BOS), `INVALID_RESPONSE`.

## 4. Fungsi klien BOS yang diekspor
`fetchStorefrontCatalog`, `fetchStorefrontProduct`, `fetchShippingQuote`, `createStorefrontOrder`, `fetchOrderTracking`, `fetchAdminBanners`, `createAdminBanner`, `updateAdminBanner`, `deleteAdminBanner`, `recordStorefrontLegalAcceptances`.

## 5. Kontrak order (server-authoritative)
`createOrderRequestSchema` (Zod, strict) **tidak menerima** harga, diskon, total, poin, atau komisi dari klien. Field yang diterima: `requestId` (8–80 alfanumerik/`_-`), `customer{name, whatsapp, address?, city?, postalCode?, notes?}`, `shipping{method: REGULAR|INSTANT|PICKUP, courierCode, serviceName, cost, destinationLatitude?, destinationLongitude?}`, `voucherCode?`, `referralAlias?`, `items[{skuCode, qty 1..99}]` (1–50 item), `legalConsent{termsAccepted:true, privacyAccepted:true, marketingOptIn?, policyVersion?}`.
Validasi tambahan: alamat ≥5 karakter untuk kurir; PICKUP biaya wajib 0; WA Indonesia `^(?:\+?62|0)8\d{7,13}$`; kode pos 5 digit. Untuk PICKUP, server menulis alamat dari `buildPickupOrderAddress()` (Playforia Lantai 2 + alamat env bila ada) dan mengabaikan alamat klien.

## 6. Rujukan
`src/lib/checkout-schema.ts`, `src/lib/banner-schema.ts`, `src/lib/types.ts`, `ARCHITECTURE.md`, `src/app/api/**/route.ts`.
