# ALPOSIA BRIDGE SYNC — website_netti

> Status: 🟡 Ada jembatan request/response (klien BOS); tidak ada sinkronisasi batch/antrian di repo ini.

## Prinsip
- Website **tidak pernah** mengakses PostgreSQL POS. Semua data lewat REST API Netti BOS dari server Next.js.
- Integrasi bersifat **pull/request-response** (katalog, produk, ongkir, order, lacak, legal, banner admin). Tidak ada worker/cron sinkronisasi lokal.
- Rahasia & tanda tangan hanya di server (`src/lib/bos-client.ts`).

## Mekanisme permintaan
| Aspek | Nilai |
|---|---|
| Autentikasi | `X-Storefront-Key: <NETTI_BOS_API_KEY>` |
| Tanda tangan | Untuk POST/PATCH: `X-Storefront-Timestamp` (Unix detik) + `X-Storefront-Signature = hex(HMAC-SHA256(secret, timestamp + "." + rawBody))` |
| Idempotensi | `X-Idempotency-Key` (order) |
| Timeout | 9s production / 15s lain; override `NETTI_BOS_TIMEOUT_MS` (min 1000ms) |
| Cache | GET dengan `next: { revalidate } `; selain itu `cache: "no-store"` |
| Fail-closed | Env kosong/placeholder → `BosConnectorError("NOT_CONFIGURED")` 503 |

## Fungsi klien (diekspor)
`fetchStorefrontCatalog`, `fetchStorefrontProduct`, `fetchShippingQuote`, `createStorefrontOrder`, `fetchOrderTracking`, `fetchAdminBanners`, `createAdminBanner`, `updateAdminBanner`, `deleteAdminBanner`, `recordStorefrontLegalAcceptances`.

## Pemetaan error
`NOT_CONFIGURED` / `UNREACHABLE` / `HTTP_ERROR` / `INVALID_RESPONSE` → `BosConnectorError` dengan status default 503. Route BFF meneruskan pesan ramah; detail tidak bocor ke klien.

## Yang dikelola BOS (bukan di repo ini)
- Harga, diskon, total, pajak/ongkir final, voucher, atribusi referral/komisi.
- Stok & reservasi atomik, pembayaran Midtrans + webhook, Biteship, data pelanggan/order, legal acceptance persistence, data banner admin.

## Aturan perubahan kontrak
1. Ubah tipe di `src/lib/types.ts` dan mapper eksplisit di `bos-client.ts`.
2. Jangan menambah field internal (HPP/margin/supplier) ke DTO.
3. Perbarui `API_CONTRACTS.md` + catat di `../log/PERUBAHAN.md`.
4. Uji dengan BOS aktif; jangan mengklaim sinkron tanpa bukti.
