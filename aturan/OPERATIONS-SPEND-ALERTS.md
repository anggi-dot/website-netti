# OPERATIONS-SPEND-ALERTS.md — Checklist Spend Alerts & Kesiapan Trafik `netti.id`

Dokumen operasional ini berisi batas peringatan biaya (*spend alerts*) dan kuota layanan pihak ketiga sebelum `netti.id` dibuka untuk trafik promosi, Flash Sale, atau kampanye Live Shopping.

## 1. Hosting & Bandwidth (Vercel / Cloud Run / Reverse Proxy)
- **Spend Management Hard/Soft Cap:** aktifkan notifikasi email/Slack di **50%**, **80%**, dan **100%** dari anggaran bulanan.
- **Image Bandwidth Guard:** seluruh banner CMS sudah dikompresi otomatis ke `.webp` oleh `sharp` (maks. 1600×760 desktop / 900×600 mobile) dan gambar *below the fold* memakai `loading="lazy"`.
- **Cache-Control:** endpoint `GET /api/storefront/catalog` menggunakan `max-age=15, stale-while-revalidate=30` agar lonjakan trafik tidak langsung menghantam database.

## 2. Rate Limiting (`@upstash/ratelimit` + Upstash Redis)
- **Quota Alert:** pasang peringatan pada **70%** dan **90%** kuota harian *commands* Upstash Redis.
- **Konfigurasi Proxy:** pastikan `TRUST_PROXY_HEADERS=true` dan `TRUSTED_PROXY_HOPS` sesuai jumlah proxy/CDN di depan server agar *rate limit* (`checkout`, `voucher_validate`, `referral_track`, `admin_auth`) tidak dapat di-*bypass* dan tidak memblokir semua pembeli di satu IP proxy.

## 3. Gerbang Pembayaran (Midtrans)
- **Pemisahan Lingkungan:** pastikan `NODE_ENV=production` dan `MIDTRANS_MODE=production` menggunakan *Production Server Key* (simulator `/api/storefront/payments/simulate` otomatis dinonaktifkan).
- **Alert Webhook Failure:** aktifkan notifikasi email Midtrans Dashboard bila tingkat kegagalan pengiriman *webhook* (`5xx` / *timeout*) melebihi **2%** dalam 15 menit.
- **Monitoring Biaya MDR:** pantau laporan transaksi harian untuk mendeteksi lonjakan biaya transaksi atau percobaan pembayaran tidak wajar.

## 4. Agregator Pengiriman (Biteship)
- **Saldo & Kuota API:** aktifkan notifikasi saldo minimum Biteship serta peringatan bila jumlah *request* `/shipping/quote` melonjak > 3× rata-rata harian (*rate limit* saat ini `30 req/60s` per klien).
- **Timeout Proteksi:** batas *timeout* sisi server `8 detik` pada `fetchShippingQuote` mencegah *worker* menggantung saat API kurir melambat.

## 5. Database PostgreSQL
- **Connection Pool:** `PG_POOL_MAX=15` (`idleTimeoutMillis: 30s`, `connectionTimeoutMillis: 5s`) di `netti-bos/src/db.ts`.
- **Alert Resource:** pasang peringatan pada **75% CPU**, **80% storage**, dan **80% max_connections**.
- **Indeks Terpasang:** `WebsiteBanner(position, isActive, sortOrder)`, `WebsiteBanner(isActive, startDate, endDate)`, `LegalAcceptanceRecord(orderId)`, `LegalAcceptanceRecord(userId)`, `LegalAcceptanceRecord(policyType, acceptedAt)`.

## 6. Error Tracking & Log Volume
- **Error Tracker Terpusat:** atur `ERROR_TRACKING_WEBHOOK_URL` (HTTPS) ke kanal monitoring/Slack/Sentry relay.
- **Pencegahan Kebocoran Data:** seluruh error diproses melalui `captureServerError()` di `src/lib/error-tracker.ts` yang otomatis menyensor field sensitif (`secret`, `token`, `cookie`, `signature`, `whatsapp`, `email`, `address`).
- **Rate Cap Log:** pasang peringatan spike error `5xx` (> 10 error dalam 5 menit) agar lonjakan log tidak membengkakkan biaya observability.
