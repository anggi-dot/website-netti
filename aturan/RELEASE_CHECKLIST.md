# RELEASE CHECKLIST — website_netti

> Diperbarui: 2026-12-19. Jalankan sebelum deploy/trafik promosi.

## A. Kualitas kode
- [ ] Perbaiki 3 error `tsc` (route studio & test studio-store) → `npm run typecheck` lulus.
- [ ] `npm run lint` lulus (0 warning).
- [ ] `npm test` lulus (54 test saat ini; 3 kegagalan baseline `studio-store` diselesaikan di Fase 4).
- [ ] `npm run build` sukses.
- [ ] `git status` bersih / perubahan terreview; `git diff` tidak memuat secret.

## B. Konfigurasi & keamanan
- [ ] `.env` production: `NETTI_BOS_API_URL/API_KEY/HMAC_SECRET`, `WEBSITE_ADMIN_API_SECRET`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_MODE=production`, Upstash, `TRUST_PROXY_HEADERS`/`TRUSTED_PROXY_HOPS` sesuai topologi.
- [ ] Tidak ada placeholder `change-me-*`; tidak ada secret di `NEXT_PUBLIC_`.
- [ ] `WEBSITE_ADMIN_API_SECRET` terkonfigurasi (wajib di semua mode) dan login admin diuji.
- [ ] Simulator `/payments/simulate` mengembalikan 403.
- [ ] Rate limit memakai Upstash (bukan memory) & header proxy benar.
- [ ] Header keamanan aktif (nosniff, X-Frame-Options, frame-ancestors, Referrer-Policy, Permissions-Policy).
- [ ] Backup offline DB (runbook `netti-bos`) terbaru + uji restore.

## C. Fungsional E2E (dengan BOS aktif)
- [ ] Katalog/produk menampilkan data BOS; zero-HPP (tidak ada field HPP di network/UI).
- [ ] Tambah keranjang → checkout REGULAR/INSTANT/PICKUP; PICKUP ongkir 0.
- [ ] Voucher valid/invalid, stok habis, referral `?ref=alias` tercatat.
- [ ] Order → snapshot token/paymentUrl valid → simulasi/lunas Midtrans → stok terpotong; kedaluwarsa → stok kembali (di BOS).
- [ ] Lacak pesanan dengan nomor + 4 digit WA; data pribadi tidak bocor.
- [ ] Admin: banner upload desktop/mobile, jadwal tayang, urutan; Studio simpan & reload; tombol keyboard reorder.
- [ ] Halaman legal `/legal/*` + redirect `/privacy`, `/terms`; consent banner.

## D. Operasional (OPS)
- [ ] Spend alert 50/80/100%, kuota Upstash 70/90%, Midtrans webhook failure >2%/15m, Biteship saldo & lonjakan, DB CPU/storage/connections.
- [ ] `ERROR_TRACKING_WEBHOOK_URL` HTTPS + uji redaksi.
- [ ] Cache-Control katalog & aset benar.

## E. Pendaftaran rilis
- [ ] Catat di `../log/PERUBAHAN.md`.
- [ ] Perbarui `STATE_AND_DECISIONS.md` bila ada keputusan baru.
