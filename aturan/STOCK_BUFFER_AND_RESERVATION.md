# STOCK BUFFER & RESERVATION — website_netti

> Status: ⛔ Logika stok ada di **Netti BOS** (di luar repo). Di repo ini hanya pengiriman `skuCode` + `qty` dan tampilan status stok.

## Alur (menurut runbook & kode)
1. Website menampilkan `availableQty`/`stockStatus` dari katalog BOS (read-only).
2. Checkout mengirim `items[{ skuCode, qty }]` + `requestId` ke `POST /api/storefront/orders`; body maks 32 KB; divalidasi Zod.
3. BOS memanggil fungsi atomik `website_cms.reserve_sku_stock_atomic(p_reservation_key, location_uuid, sku_uuid, qty)` dengan `SELECT ... FOR UPDATE` pada baris `StockBalance` + ledger `stock_reservation_ledger` untuk idempotensi.
4. Jika pembayaran batal/kedaluwarsa, BOS memanggil `release_sku_stock_atomic(reservation_key)`.
5. Immutable invariant: constraint `chk_stock_balance_non_negative CHECK ("quantity" >= 0)`.

## Yang dikodekan di repo ini
- `createOrderRequestSchema` menolak qty <1 atau >99; maks 50 SKU per pesanan.
- `requestId` + `X-Idempotency-Key` dikirim ke BOS agar retry tidak memotong stok dua kali.
- Ada test model invariant in-memory di `src/lib/studio-store.test.ts` ("Atomic stock reservation concurrency guard") — model simulasi, bukan uji DB nyata.

## Buffer stok
- Tidak ada konfigurasi stock buffer di repo ini (tidak ditemukan env/skema). Jika BOS memiliki buffer/limit, nilainya diatur di BOS.
- Status `LIMITED` untuk sisa ≤3 hanya tampilan (fallback), bukan aturan reservasi.

## Aturan
- Jangan menyimpan/menghitung stok lokal; jangan mengurangi stok di sisi website.
- Perubahan fungsi SQL harus di repo `netti-bos` + review DBA; catat di runbook.
- Uji konkurensi harus dijalankan terhadap PostgreSQL BOS sebelum produksi.
