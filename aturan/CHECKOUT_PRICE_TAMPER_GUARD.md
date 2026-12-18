# CHECKOUT PRICE TAMPER GUARD — website_netti

> Status: ✅ Guard di sisi website ada (schema ketat + allow-list); **otoritas harga final di BOS**. Diperbarui: 2026-12-16.

## Guard di repo ini
1. **Schema strict** `createOrderRequestSchema` (`src/lib/checkout-schema.ts`):
   - Tidak menerima `price`, `discount`, `total`, `points`, `commission`, atau field asing (`.strict()` → ditolak 400).
   - Menerima hanya `items[{ skuCode, qty }]`, data pelanggan, pengiriman, voucher, referral, consent, `requestId`.
2. **Allow-list payload ke BOS** di `orders/route.ts`: hanya field bersih yang diteruskan; field tak dikenal tidak pernah diteruskan.
3. **Aturan pengiriman**: PICKUP wajib biaya 0; alamat wajib untuk kurir; koordinat dibatasi.
4. **Voucher**: hanya kode yang divalidasi ke katalog BOS; diskon dihitung BOS. Website menampilkan info, bukan mengurangi total final.
5. **Idempotensi**: `requestId` (regex 8–80) + `X-Idempotency-Key` mencegah duplikasi/retry ganda.
6. **Rate limit** `checkout` 10/60s dan batas body 32 KB.
7. **Konsentrasi legal** (terms & privacy) wajib true + versi kebijakan.

## Yang tetap menjadi tanggung jawab BOS
- Menghitung ulang harga per `skuCode`, diskon voucher, ongkir final, total; mengabaikan nilai klien.
- Memeriksa kepemilikan/kuota voucher & referral, stok atomik, serta status pembayaran dari webhook.
- Menolak order bila jumlah/komponen tidak cocok dengan harga katalog.

## Catatan
- `shipping.cost` dikirim dari klien (dibatasi 0..5.000.000) karena UI menampilkan pilihan ongkir; **BOS wajib memverifikasi ulang** terhadap quote resmi.
- Jangan menambah field nominal/poin apa pun ke schema order.
- Uji regresi: kirim body dengan `price`/`total` palsu → harus 400/tidak diteruskan.
