# STATE & DECISIONS — website_netti

> Diperbarui: 2026-12-19. Status repo: branch kerja `feat/checkout-pickup-ux` (dari `fix/upload-security`).

## Keputusan arsitektur (ADR ringkas)

| ID | Keputusan | Alasan | Konsekuensi |
|---|---|---|---|
| D-01 | Storefront repo terpisah dari `netti-bos` | Zero blast radius ke POS | Integrasi lewat API saja |
| D-02 | Semua akses data via BFF server-side | Rahasia tidak ke browser, validasi terpusat | Semua fitur baru butuh route BFF |
| D-03 | HMAC-SHA256 untuk request tulis; `X-Storefront-Key` untuk autentikasi | Integritas & replay window 300s | BOS wajib verifikasi |
| D-04 | DTO mapper eksplisit (zero-HPP) | Cegah kebocoran HPP/margin/supplier | Field baru tidak otomatis terekspos |
| D-05 | Fail-closed + idempotensi order | Cegah data palsu & pesanan ganda | Checkout bergantung BOS |
| D-06 | Zero data fiktif di UI | Kepercayaan pembeli | Tidak ada rating/terjual palsu |
| D-07 | Design tokens locked, single light theme | Konsistensi brand & konversi | Tanpa dark mode; jangan tambah warna liar |
| D-08 | Admin CMS di repo ini, login terpisah | Isolasi dari ALPOSIA | Perlu `WEBSITE_ADMIN_API_SECRET` |
| D-09 | Config studio berupa file JSON + Zod, tulis atomik | Sederhana, terisolasi, aman | Tidak multi-instance tanpa storage bersama |
| D-10 | Banner CMS via BOS; upload lokal Sharp→WebP | Kompresi & validasi gambar terpusat | Upload tersimpan di `public/` |
| D-11 | Rate limit Upstash, failover memory | Lindungi endpoint publik | Wajib set `TRUST_PROXY_HEADERS` di belakang proxy |
| D-12 | Next.js 16 docs di `node_modules/next/dist/docs` wajib dibaca | Ada breaking changes | Jangan asumsi API versi lama |
| D-13 | Upload fail-closed: `Content-Length` guard sebelum multipart, Sharp 25 MP, `removeWhiteBg` output ≤2 MB; admin auth fail-closed tanpa secret di semua mode | Cegah DoS parsing/pixel bomb dan akses admin dev di `0.0.0.0` | Admin butuh `WEBSITE_ADMIN_API_SECRET` juga di development; test upload/auth baru |
| D-14 | Pickup memakai lokasi Playforia Lantai 2 (fallback di `legal-config`) dan voucher checkout divalidasi ke BOS; tidak ada kode promo hardcoded | Zero promo fiktif & informasi pickup konsisten | Alamat jalan hanya dari env; progress subsidi hanya untuk voucher `FREE_SHIPPING` tervalidasi |
| D-15 | Splash overlay dihapus; React Query hanya di admin Banner CMS; fallback hero WebP; katalog di-cache/dedupe per filter 15s; logo header GPU-only | LCP/CLS/bundle lebih baik tanpa mengorbankan data BOS | `images.unoptimized` tetap aktif sampai semua gambar migrasi ke `next/image`; wildcard remote dihapus |

## Status implementasi (per 2026-12-19)
- ✅ Katalog/produk/keranjang/checkout/lacak, consent, wishlist lokal, legal pages, admin CMS (banner + studio), referral tracking, voucher validation, payment simulator sandbox.
- 🟡 Referral: baru tracking; wallet/komisi tidak di repo. Member: halaman marketing + env harga; poin tidak di repo.
- ⛔ Tidak ada di repo: auth pelanggan (login/password/OTP), 2FA/RBAC admin, loyalty points/tiers, wallet/komisi anti-fraud, admin flash sale khusus.
- ⚠️ Kualitas: `tsc --noEmit` gagal 3 error baseline (`studio-store`/route studio); `vitest` (threads) 63/66 lulus (3 kegagalan baseline `studio-store`); `npm run lint` lulus; `npm run build` belum diverifikasi.

## Risiko terbuka
1. `captureServerError("admin_studio_put", err)` di route studio (salah signature).
2. Test `studio-store.test.ts` basi (`DEFAULT_STUDIO_CONFIG`, `welcomeCtaUrl`).
3. `images.unoptimized: true` dipertahankan (gambar storefront masih `<img>`); wildcard `https://**` sudah dihapus. LCP/CLS/bundle belum diukur di browser nyata (Fase 4).
4. Drift dokumen: TECHNICAL-PLAN menulis Next 16.4.3 (aktual 16.5.1); STYLE menyebut Prisma `WebsiteBanner` (milik BOS).
5. `.env.example` belum memuat banyak variabel yang dipakai kode (lihat `ENVIRONMENT_MATRIX.md`).

## Format keputusan baru
Tambahkan baris tabel + catat perubahan di `../log/PERUBAHAN.md`.
