# FLASH SALE & CAMPAIGN ADMIN — website_netti

> Status: 🟡 Promo/flash sale tampil via slot banner + countdown; **belum ada modul admin flash sale/kampanye khusus di repo**.

## Yang tersedia
- Slot **`FLASH_SALE_STRIP`** pada Banner CMS (jadwal tayang `startDate`–`endDate`, aktif/nonaktif, urutan) dengan `FLASH_SALE_STRIP` + `PromoCountdown` menghitung mundur dari `endDate` (tanggal nyata, bukan angka statis).
- `WEBSITE_SECTION_TYPES` mencakup `FLASH_SALE` untuk section builder (judul/filter/tema/aktif).
- Voucher promo dari katalog BOS (kuota/min spend), referral, dan live shopping banner yang hanya aktif bila diaktifkan Owner di BOS.
- Banner `BOTTOM_COMMUNITY` untuk kampanye referral; `TRIPLE_ROW`/side slot untuk promo.

## Yang belum ada
- Entitas "kampanye" / "flash sale" tersendiri (nama, periode, produk terpilih, kuota, harga coret) di repo ini.
- CRUD flash sale di admin; penjadwalan diskon/kuota dilakukan di BOS (sumber harga & promo).
- Aturan anti data fiktif: countdown & label harus berasal dari data BOS/banner.

## Rekomendasi
- Bila modul kampanye dibangun, letakkan definisi kampanye di BOS (server-authoritative) dan di website hanya editor jadwal/tampilan.
- Jangan menghitung harga diskon di klien; tampilkan `promoVouchers`/`price` dari BOS.
- Selaraskan dengan `BANNER_AND_SLIDER_MANAGER.md`, `PROMO_DISCOUNT_AND_VOUCHER.md`, `STYLE.md`.
