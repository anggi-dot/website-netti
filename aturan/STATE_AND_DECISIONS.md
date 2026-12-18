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
| D-16 | Baseline `studio route`/`studio-store.test.ts` diperbaiki; Playwright E2E 390/1440 dengan mock BOS lokal; GitHub Actions gate rilis | Rilis punya gate otomatis dan regresi layout/checkout tertangkap | E2E mock bukan pengganti uji BOS asli; CI belum dieksekusi dari mesin lokal |
| D-17 | `aturan/DESIGN.md` (designmd YAML tokens + rationale) menjadi sumber token; cleanup upload banner yatim hanya di `public/banners/uploads` dan bukan fallback/shared | Desain dan aset tidak drift; file yatim aman dibersihkan | `design:lint` masuk CI; cleanup best-effort jika BOS list gagal |
| D-18 | Logo lokal header/footer memakai `next/image`; gambar produk/banner dinamis BOS tetap `<img>` dengan `width`/`height`/`sizes`/`loading="lazy"`; hero LCP `eager` + `fetchPriority="high"` | Optimasi aset aman tanpa memutus URL dinamis BOS | `images.unoptimized: true` dipertahankan; audit chunk Fase 6: 36 chunk / ±1.355 KB total |
| D-19 | Panel `/mitra-referral` + generator tautan (alias regex ketat, tombol salin 44px); `/member` menampilkan unavailable state poin/tier secara jujur; CMS menampilkan status sinkronisasi | Fitur bisnis siap tanpa data fiktif & tetap menunggu kontrak BOS | Ringkasan klik/konversi/komisi dan poin/tier belum diisi sampai endpoint BOS tersedia (lihat `API_CONTRACTS.md` §6) |

## Status implementasi (per 2026-12-19)
- ✅ Katalog/produk/keranjang/checkout/lacak, consent, wishlist lokal, legal pages, admin CMS (banner + studio), referral tracking, voucher validation, payment simulator sandbox.
- 🟡 Referral: tracking + panel generator tautan sudah ada; ringkasan klik/konversi/saldo komisi menunggu endpoint BOS. Member: halaman informasi + unavailable state poin/tier; data poin/tier menunggu BOS.
- ⛔ Tidak ada di repo: auth pelanggan (login/password/OTP), 2FA/RBAC admin, loyalty points/tiers, wallet/komisi anti-fraud, admin flash sale khusus.
- ✅ Kualitas: `design:lint` 0 errors; `tsc --noEmit` lulus; `vitest` (threads) 14 file/73 test lulus; `npm run lint` lulus; `npm run build` sukses (33 halaman); Playwright E2E 8 test lulus (mock BOS, 390×844 & 1440×900).

## Risiko terbuka
1. `images.unoptimized: true` dipertahankan (gambar storefront masih `<img>`); wildcard `https://**` sudah dihapus. LCP/CLS/bundle belum diukur di browser nyata/Lighthouse.
2. `.github/workflows/ci.yml` belum dieksekusi di GitHub dari mesin lokal; Playwright browser diinstall saat CI run.
3. E2E memakai mock BOS lokal; uji dengan BOS/Midtrans asli tetap ada di `RELEASE_CHECKLIST.md`.
4. Drift dokumen: TECHNICAL-PLAN menulis Next 16.4.3 (aktual 16.5.1); STYLE menyebut Prisma `WebsiteBanner` (milik BOS).
5. `.env.example` sudah diselaraskan; endpoint BOS untuk loyalty poin/tier dan referral summary belum tersedia sehingga UI memakai unavailable state.

## Format keputusan baru
Tambahkan baris tabel + catat perubahan di `../log/PERUBAHAN.md`.
