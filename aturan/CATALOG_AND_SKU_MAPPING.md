# CATALOG & SKU MAPPING — website_netti

> Status: ✅ Mapping katalog & SKU ada di `src/lib/bos-client.ts` + `src/lib/types.ts`.

## Sumber data
Katalog diambil dari BOS via `fetchStorefrontCatalog()` dan detail via `fetchStorefrontProduct(code)`. Tidak ada tabel produk lokal.

## Bentuk data publik (DTO)
**StorefrontProductSummary**
`code`, `name`, `brand`, `category`, `price`, `weightGrams`, `stockStatus`, `availableQty`, `isBundle`, `thumbnailUrl`.

**StorefrontProductDetail** = summary + `description`, `images[{url, thumbUrl?, alt, isPrimary?}]`, `variants[{skuCode, label, price, weightGrams, availableQty, stockStatus}]`, `bundleComponents?[{skuCode, name, qty}]`.

**Field terlarang** (tidak pernah dipetakan): `hpp`, `costRecord`, `margin`, `supplier`, dan field internal lain. Semua nilai numerik dinegosiasikan aman: `Math.max(0, Number(...) || 0)`.

## Normalisasi stok
`normalizeStockStatus(value, qty)`:
- Jika BOS mengirim `AVAILABLE`/`LIMITED`/`OUT_OF_STOCK` → dipakai.
- Fallback: `qty <= 0` → `OUT_OF_STOCK`; `qty <= 3` → `LIMITED`; selainnya `AVAILABLE`.

## SKU & kode
- `skuCode`: regex `^[A-Za-z0-9_-]{2,48}$` (dipakai di keranjang/checkout).
- `code` produk dipakai di route `/produk/[code]`.
- Order number: `^[A-Za-z0-9_-]{4,40}$`.
- Item checkout: `{ skuCode, qty 1..99 }`, maks 50 jenis item; **harga tidak dikirim** (server BOS yang menentukan).

## Kategori, brand, bundle
- Filter katalog memakai `category`, `brand`, ketersediaan; `isBundle` dan `bundleComponents` dipakai untuk paket.
- Voucher dari katalog: `{ code, name, type: FREE_SHIPPING|VOUCHER_PCT|VOUCHER_RP, minSpendRp, maxSubsidyCapRp, discountValue, endDate? }`.
- Referral program & live stream juga bagian dari respons katalog (`StorefrontReferralProgram`, `StorefrontLiveStream`).
- Banner: `StorefrontBanner` `{ id, title, subtitle?, ctaLabel?, imageUrl, targetUrl? }` (slot lama) dan `WebsiteBannerDto` (slot CMS baru).

## Aturan
- Jangan menambah field DTO tanpa review zero-HPP.
- Semua angka dari BOS diperlakukan tidak tepercaya: clamp & parse aman.
- Selaraskan perubahan dengan `API_CONTRACTS.md`.
