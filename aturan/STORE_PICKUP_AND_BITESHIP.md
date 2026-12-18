# STORE PICKUP & BITESHIP — website_netti

> Status: ✅ Metode pengiriman & pickup tervalidasi di repo; tarif Biteship dihitung BOS.

## Metode pengiriman
`ShippingMethod = "REGULAR" | "INSTANT" | "PICKUP"`.

| Aspek | REGULAR / INSTANT | PICKUP |
|---|---|---|
| Alamat | Wajib ≥5 karakter | Tidak wajib (di-rewrite server) |
| Ongkir | Dikirim dari klien (divalidasi) → final di BOS | **Wajib 0** (superRefine schema) |
| Kurir | `courierCode`, `serviceName` | Tetap ada field kontrak |
| Alamat tersimpan | Alamat pelanggan | "Ambil di Toko (Store Pickup) — Playforia Lantai 2 (Baby Shop by Netti)" + alamat env bila terkonfigurasi |

- Pickup hours/alamat toko dari env `NEXT_PUBLIC_STORE_PICKUP_HOURS`, `NEXT_PUBLIC_STORE_ADDRESS` (footer & halaman terkait). Nama lokasi fallback: **Playforia Lantai 2 (Baby Shop by Netti)** (`src/lib/legal-config.ts`). Alamat jalan hanya ditampilkan bila env diisi (bukan placeholder); jangan mengarang alamat.
- Label metode di `src/lib/format.ts` (`getShippingMethodLabel`); label layanan pickup dari `getPickupServiceLabel`, alamat order pickup dari `buildPickupOrderAddress`.

## Biteship
- Website memanggil `POST /api/storefront/shipping/quote` → rate limit `shipping_quote` (30/60s) → `fetchShippingQuote` ke BOS (server-side).
- Di `OPERATIONS-SPEND-ALERTS.md`: Biteship timeout server **8 detik**, alert saldo/kuota, lonjakan >3× rata-rata.
- Koordinat tujuan opsional: `destinationLatitude` (-90..90), `destinationLongitude` (-180..180).
- Tidak ada pemanggilan Biteship langsung dari browser/repo ini (kunci Biteship di BOS).

## Cutoff & instant
- Env `NEXT_PUBLIC_STORE_INSTANT_CUTOFF` (label/informasi cutoff instan) dipakai UI.
- `NEXT_PUBLIC_STORE_HOURS` untuk jam operasional.

## Aturan
- Jangan mengizinkan PICKUP dengan ongkir >0; checkout wajib menampilkan lokasi Playforia Lantai 2, alamat env bila ada, dan jam pickup.
- Jangan mempercayai biaya ongkir final dari klien; BOS wajib menghitung ulang.
- Perubahan integrasi Biteship diuji dengan sandbox BOS.
