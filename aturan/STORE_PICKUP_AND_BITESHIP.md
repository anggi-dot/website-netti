# STORE PICKUP & BITESHIP — website_netti

> Status: ✅ Metode pengiriman & pickup tervalidasi di repo; tarif Biteship dihitung BOS.

## Metode pengiriman
`ShippingMethod = "REGULAR" | "INSTANT" | "PICKUP"`.

| Aspek | REGULAR / INSTANT | PICKUP |
|---|---|---|
| Alamat | Wajib ≥5 karakter | Tidak wajib (di-rewrite server) |
| Ongkir | Dikirim dari klien (divalidasi) → final di BOS | **Wajib 0** (superRefine schema) |
| Kurir | `courierCode`, `serviceName` | Tetap ada field kontrak |
| Alamat tersimpan | Alamat pelanggan | "Ambil di Toko (Store Pickup)" |

- Pickup hours/alamat toko dari env `NEXT_PUBLIC_STORE_PICKUP_HOURS`, `NEXT_PUBLIC_STORE_ADDRESS` (footer & halaman terkait).
- Label metode di `src/lib/format.ts` (`getShippingMethodLabel`).

## Biteship
- Website memanggil `POST /api/storefront/shipping/quote` → rate limit `shipping_quote` (30/60s) → `fetchShippingQuote` ke BOS (server-side).
- Di `OPERATIONS-SPEND-ALERTS.md`: Biteship timeout server **8 detik**, alert saldo/kuota, lonjakan >3× rata-rata.
- Koordinat tujuan opsional: `destinationLatitude` (-90..90), `destinationLongitude` (-180..180).
- Tidak ada pemanggilan Biteship langsung dari browser/repo ini (kunci Biteship di BOS).

## Cutoff & instant
- Env `NEXT_PUBLIC_STORE_INSTANT_CUTOFF` (label/informasi cutoff instan) dipakai UI.
- `NEXT_PUBLIC_STORE_HOURS` untuk jam operasional.

## Aturan
- Jangan mengizinkan PICKUP dengan ongkir >0.
- Jangan mempercayai biaya ongkir final dari klien; BOS wajib menghitung ulang.
- Perubahan integrasi Biteship diuji dengan sandbox BOS.
