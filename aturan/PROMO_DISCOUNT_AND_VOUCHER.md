# PROMO, DISCOUNT & VOUCHER — website_netti

> Status: 🟡 Validasi voucher + tampilan promo ada di repo; perhitungan & manajemen voucher di BOS.

## Voucher
- Sumber: `promoVouchers` dari katalog BOS; tipe `FREE_SHIPPING`, `VOUCHER_PCT`, `VOUCHER_RP` dengan `minSpendRp`, `maxSubsidyCapRp`, `discountValue`, `endDate?`.
- Format kode: regex `^[A-Z0-9_-]{4,24}$`, dinormalisasi uppercase (`normalizeVoucherCode`).
- `POST /api/storefront/voucher/validate` (rate limit 20/60s, body 4 KB):
  - ambil katalog BOS, cek keberadaan kode;
  - tolak `VOUCHER_NOT_FOUND` atau `MIN_SPEND_NOT_MET` (kembalikan `remainingRp`);
  - kembalikan `{ valid, voucher } ` untuk tampilan.
- Saat checkout, `voucherCode` dikirim ke BOS; **BOS menghitung diskon final**. Klien tidak pernah mengirim nominal diskon.
- UI: `PromoBar`, `PromoCountdown`, input voucher checkout yang memanggil `POST /api/storefront/voucher/validate` (debounce, abort, status valid/invalid). Estimasi potongan di checkout dihitung dari data voucher BOS yang tervalidasi (`src/lib/voucher-display.ts`); final tetap di BOS. `FreeShippingProgress` hanya tampil untuk voucher `FREE_SHIPPING` tervalidasi dengan threshold/cap/kode dari BOS. Tidak ada kode voucher (mis. `GRATISONGKIR`/`NETTIWEB10`) hardcoded di komponen promo atau default Studio; copy memakai "subsidi ongkir" (bukan "Gratis Ongkir" penuh) karena dibatasi `maxSubsidyCapRp`.

## Promo & flash sale
- Slot `FLASH_SALE_STRIP` pada Banner CMS; hitung mundur dari `endDate` banner (bukan angka fiktif).
- `BANNER_AND_SLIDER_MANAGER.md` untuk jadwal tayang.
- Live shopping banner hanya tampil bila diaktifkan Owner dari BOS (tidak ada aktivasi lokal).

## Aturan
- Zero promo/diskon fiktif; jangan hardcode program tanpa data BOS.
- Validasi voucher di server; jangan pernah menerapkan diskon di klien lalu mengirim total.
- Manajemen voucher (buat/ubah kuota) tidak ada di repo ini — dilakukan di BOS.
