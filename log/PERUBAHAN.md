# Log Perubahan — website_netti

Semua perubahan pada workspace ini dicatat di sini. Format: tanggal (Asia/Jakarta) — ringkasan — file — alasan — verifikasi.




## 2026-12-19 — Fase 7: Panel Mitra Referral, Fondasi Loyalty & Status Sinkronisasi CMS

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `feat/fase-7-referral-loyalty-cms` (dari `perf/fase-6-images-and-cleanup` commit `876e333`; belum di-commit/di-push)

**Diubah:**
- `src/lib/referral-links.ts` (baru) + `src/lib/referral-links.test.ts` (baru) — sanitasi alias `^[a-z0-9_-]{3,32}$` (NFKC/lowercase, buang karakter non-aman, tolak panjang >32), generator `https://netti.id/?ref=<alias>`, anti-XSS.
- `src/components/ReferralCapture.tsx` — memakai `sanitizeReferralQueryParam` untuk `?ref=`.
- `src/components/ReferralPartnerPanel.tsx` (baru) + `src/app/mitra-referral/page.tsx` (baru) — input alias, tautan otomatis, tombol salin ≥44px dengan clipboard + toast `sonner`, unavailable state jujur untuk klik/konversi/saldo komisi.
- `src/app/member/page.tsx` — tombol/tautan ke `/mitra-referral` dan panel *Status Poin & Tier Netti Club* dengan unavailable state (`—` / "Menunggu endpoint BOS"), `tabular-nums`.
- `src/components/StoreFooter.tsx` — tautan "Mitra referral".
- `src/components/admin/BannerCmsClient.tsx` — indikator status query BOS (tersinkron/menyinkronkan/gagal) `role=status`.
- `src/components/admin/WebsiteStudioClient.tsx` — indikator config lokal terisolasi (tidak memakai koneksi BOS) + status saat menyimpan; auth fail-closed tidak diubah.
- `src/app/globals.css` — style panel referral, loyalty availability, dan badge sinkronisasi CMS.
- `e2e/storefront.spec.ts` — test baru 390×844 & 1440×900: generator tautan referral, tombol salin ≥44px, unavailable state, dan panel loyalty `/member`.
- Dokumen: `API_CONTRACTS.md` (§6 kontrak BOS yang menunggu: loyalty & referral), `AFFILIATE_REFERRAL_WALLET.md`, `LOYALTY_POINTS_AND_TIERS.md`, `ADMIN_CMS_ROLES.md`, `TESTING.md`, `CICD.md`, `STATE_AND_DECISIONS.md`.

**Verifikasi nyata:**
- `npm run design:lint` → 0 errors, 8 warnings orphaned-tokens.
- `npm run lint` → exit 0, 0 warning.
- `npm run typecheck` → exit 0.
- `npx vitest run --pool=threads` → 14 files, 73 tests passed.
- `npm run build` → sukses (Next.js 16.5.1, 33 halaman; rute `/mitra-referral` tersedia).
- `npm run test:e2e` → 8 passed (48.1s) — 4 skenario × mobile-390 & desktop-1440.
- `e2e/mock-bos-server.mjs` tidak memerlukan endpoint baru karena panel referral/loyalty memakai unavailable state yang belum memanggil BOS; kontrak endpoint BOS yang dibutuhkan tercatat di `API_CONTRACTS.md`.

**Status:** Selesai Fase 7; menunggu review akhir. **Belum di-commit dan belum di-push.**

---

## 2026-12-19 — Fase 6: Performa Gambar, Copy Promo, .env.example & Drift Dokumen

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `perf/fase-6-images-and-cleanup` (dari `main` yang sudah memuat Fase 5; belum di-push)

**Diubah:**
- `src/app/wishlist/page.tsx` — copy `.wishlist-register-nudge` tidak lagi menjanjikan voucher belanja pertama; menyebut info promo resmi dari Baby Shop by Netti.
- `src/components/StoreHeader.tsx` — copy greeting akun diselaraskan; logo lokal (checkout, compact, utama, nav drawer) memakai `next/image` dengan `width`/`height`/`sizes`/`loading` yang sesuai.
- `src/components/StoreFooter.tsx` — logo lokal memakai `next/image`.
- `src/components/HeroBentoSection.tsx`, `ProductCard.tsx`, `ProductDetailClient.tsx`, `BrandCard.tsx`, `src/app/keranjang/page.tsx`, `src/components/CartDrawer.tsx` — `sizes` konsisten; dimensi eksplisit, lazy-loading gambar di bawah fold, hero LCP tetap `eager` + `fetchPriority="high"`; thumbnail keranjang/detail memiliki `decoding="async"`.
- `.env.example` — variabel server & publik yang hilang ditambahkan (timeout BOS, admin secret, rate limit/Upstash, proxy, error tracking, identitas/legal toko, harga member) tanpa nilai rahasia.
- `playwright.config.ts` — timeout test dinaikkan 60 detik untuk mengantisipasi cold start CI.
- Dokumen: `ENVIRONMENT_MATRIX.md`, `LAYOUT_AND_SECTION_BUILDER.md`, `STOREFRONT_UX_AND_LOADING.md`, `DEBUG_PLAYBOOK.md`, `PERFORMANCE_BUDGET.md`, `MEDIA_ASSET_OPTIMIZATION.md`, `STATE_AND_DECISIONS.md`.

**Verifikasi:**
- `npm run lint` → exit 0, 0 warning.
- `npm run typecheck` → exit 0.
- `npx vitest run --pool=threads` → 13 files, 69 tests passed.
- `npm run build` → sukses (Next.js 16.5.1, 32 halaman, tanpa warning Turbopack).
- `npm run test:e2e` → 6 passed (24.2s) setelah rerun; run pertama cold-start mobile timeout, timeout dinaikkan ke 60 detik.
- Audit chunk static: 36 chunk / ±1.355 KB total; CSS utama ±96 KB; belum ada pengukuran Lighthouse/bundle analyzer.

**Status:** Selesai Fase 6; commit lokal sebelum Fase 7.

---

## 2026-12-19 — Fase 5: DESIGN.md, WCAG Lint & Cleanup Upload Banner Yatim

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `feat/fase-5-design-and-cleanup` (dari `main`; belum di-push)

**Diubah:**
- `aturan/DESIGN.md` (baru) — YAML tokens + rationale sesuai format `@google/design.md`; sinkron dengan token `globals.css` (`#F8FAFC`, `#DB2777`, `#BE185D`), Plus Jakarta Sans without alternates, `tabular-nums`, target sentuh 44px, dan guard zero-data-fiktif.
- `package.json` + `package-lock.json` — `@google/design.md` devDependency; script `design:lint`.
- `.github/workflows/ci.yml` — gate `npm run design:lint` setelah `npm ci`.
- `src/lib/banner-asset-cleanup.ts` (baru) — verifikasi path `public/banners/uploads`, tolak fallback/traversal/external, cleanup file yatim yang tidak direferensikan banner lain; `src/lib/banner-asset-cleanup.test.ts` (3 test).
- `src/app/api/admin/website/banners/[id]/route.ts` — PATCH & DELETE mengambil URL lama, menjalankan cleanup best-effort setelah mutasi BOS berhasil; kegagalan cleanup tidak menggagalkan aksi admin.
- Dokumen: `MEDIA_ASSET_OPTIMIZATION.md`, `TESTING.md`, `CICD.md`, `STATE_AND_DECISIONS.md`.

**Verifikasi:**
- `npm run design:lint` → 0 errors, 8 warnings orphaned-tokens.
- `npm run lint` → exit 0, 0 warning.
- `npm run typecheck` → exit 0.
- `npx vitest run --pool=threads` → 13 files, 69 tests passed.
- `npm run build` → sukses (Next.js 16.5.1, 32 halaman); warning dynamic filesystem access pada helper sudah di-suppress dengan `turbopackIgnore`.

**Status:** Selesai Fase 5; commit lokal sebelum Fase 6.

---

## 2026-12-19 — Fase 4: Fix Baseline, Playwright E2E 390/1440, Build & CI/CD

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `chore/release-readiness-ci` (dari `perf/loading-optimization`; Phase 3 commit `7bfbc09`; Phase 4 belum di-commit/di-push)

**Diubah:**
- `src/app/api/admin/website/studio/route.ts` — `captureServerError` memakai satu objek `{ area, code, error }` (error tsc baseline dihapus).
- `src/lib/studio-store.ts` — `studioSectionSchema.ctaUrl` menolak protocol-relative `//...`; `src/lib/studio-store.test.ts` diselaraskan dengan ekspor `DEFAULT_STUDIO_SECTIONS`/`DEFAULT_STUDIO_POPUP`, `welcomeModalCtaUrl`, payload `popupConfig`, dan test protocol-relative popup/section.
- `package.json` + `package-lock.json` — `@playwright/test` devDependency; script `test:e2e`.
- `playwright.config.ts` (baru) — proyek `mobile-390` (390×844) dan `desktop-1440` (1440×900); webServer mock BOS port 3100 + `next start` port 3001 dengan env dummy.
- `e2e/mock-bos-server.mjs` (baru) — mock BOS lokal deterministik (catalog, produk, voucher E2E-PROMO).
- `e2e/storefront.spec.ts` (baru) — overflow halaman, header checkout, grid checkout, logo scroll GPU-only, MobileBottomNav, pickup Playforia Lantai 2 + Rp 0, validasi voucher via API, sticky CTA vs bottom nav (6 test × 2 viewport).
- `src/app/checkout/page.tsx` — kelas `checkout-field-grid` pada grid kota/kode pos & koordinat untuk selector E2E.
- `vitest.config.ts` — `include: ["src/**/*.test.ts"]` agar spec Playwright tidak dijalankan Vitest.
- `.github/workflows/ci.yml` (baru) — Node 24, `npm ci`, lint → typecheck → vitest → build → Playwright E2E; upload report saat gagal.
- `.gitignore` — `playwright-report/`, `test-results/`, `blob-report/`.
- Dokumen: `TESTING.md`, `CICD.md`, `RELEASE_CHECKLIST.md`, `STATE_AND_DECISIONS.md`.

**Verifikasi nyata:**
- `npm run lint` → exit 0, 0 warning.
- `npm run typecheck` → exit 0 (3 error baseline sudah hilang).
- `npx vitest run --pool=threads` → Test Files `12 passed (12)`; Tests `66 passed (66)`.
- `npm run build` → sukses (Next.js 16.5.1, 32 halaman).
- `npm run test:e2e` → `6 passed (28.4s)` (mobile-390 + desktop-1440).
- Workflow GitHub Actions belum dieksekusi di GitHub dari mesin lokal.

**Status:** Selesai Fase 4; menunggu review akhir. Belum di-commit/di-push.

---

## 2026-12-19 — Fase 3: Optimasi Loading, Bundle, Gambar, Katalog & Header GPU-Only

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `perf/loading-optimization` (dari `feat/checkout-pickup-ux`; Phase 2 commit `9b74d56`; Phase 3 belum di-commit/di-push)

**Diubah:**
- `src/app/layout.tsx`, `src/components/BrandSplashLoader.tsx`, `src/app/globals.css` — overlay splash 820ms dihapus dari root layout; hanya `NettiWordmarkLoader` untuk route loading yang tersisa; CSS overlay dihapus.
- `src/components/StoreMotionProvider.tsx`, `src/components/admin/AdminQueryProvider.tsx` (baru), `src/app/admin/website/banners/page.tsx` — `QueryClientProvider`/`@tanstack/react-query` keluar dari root publik dan hanya membungkus CMS Banner.
- `next.config.ts` — `images.unoptimized: true` dipertahankan (storefront masih `<img>`), wildcard `remotePatterns https://**` dihapus; hanya local BOS `/storefront-assets/**`.
- `public/banners/hero-skincare.webp` (17.866 B), `public/banners/hero-bundle.webp` (21.410 B) dibuat dari fallback JPG via Sharp; JPG lama dipertahankan untuk kompatibilitas URL lama.
- `src/components/HeroBentoSection.tsx` — fallback `.webp`, side banner `loading="lazy"`, hero utama tetap `eager` + `fetchPriority="high"`, prop `featuredProducts` dihapus.
- `src/app/keranjang/page.tsx` — gambar item mendapat `width/height/loading="lazy"/decoding="async"`; `StoreHeader.tsx` logo `width/height`; `StoreFooter.tsx` logo `width/height/loading="lazy"`; `ProductDetailClient.tsx` gambar utama `loading="eager"` + `fetchPriority="high"`.
- `src/lib/security.ts`, `src/lib/security.test.ts`, `src/components/admin/BannerCmsClient.tsx` — default/fallback gambar hero memakai `.webp`.
- `src/app/page.tsx`, `src/components/HomeCategoryShowcase.tsx` — `featuredProducts` mati dihapus; shelf 8 produk, showcase maks 8, exclude kode yang sudah tampil di shelf/spotlight; `src/components/HeroCarousel.tsx` (tidak direferensikan) dihapus.
- `src/lib/bos-client.ts` — TTL + in-flight dedupe per filter katalog 15 detik (maks 100 key), `revalidateSeconds: 15` untuk semua query katalog, metadata `page/limit/totalPages` dari BOS dipetakan bila ada.
- `src/app/api/storefront/catalog/route.ts`, `src/app/katalog/page.tsx` — komentar strategi cache; route memakai `data.total` bila tersedia; filter tetap diteruskan ke BOS.
- `src/app/globals.css` — `.header-logo-morph` tidak lagi menganimasikan `width`/`margin-right`; hanya `transform`/`opacity` dengan `will-change: opacity, transform`.
- Test baru: `src/lib/catalog-cache.test.ts` (TTL + in-flight dedupe).
- Dokumen: `PERFORMANCE_BUDGET.md`, `BANNER_AND_SLIDER_MANAGER.md`, `MEDIA_ASSET_OPTIMIZATION.md`, `STOREFRONT_UX_AND_LOADING.md`, `STATE_AND_DECISIONS.md`, `TESTING.md`, `API_CONTRACTS.md`.

**Verifikasi:**
- `npm run lint` → exit 0, 0 warning.
- `npx vitest run --pool=threads` → Test Files `1 failed | 11 passed (12)`; Tests `3 failed | 63 passed (66)`. Test baru catalog cache lulus; 3 kegagalan hanya baseline `studio-store.test.ts`.
- `npm run typecheck` → hanya 3 error baseline `studio-store`/route studio; tidak ada error baru.
- `npm run build` belum dijalankan (Fase 4).

**Status:** Selesai Fase 3; menunggu persetujuan Fase 4. Belum di-commit/di-push.

---

## 2026-12-19 — Fase 2: Pickup Playforia Lantai 2, Voucher BOS, Mobile Nav & Responsif 390px

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `feat/checkout-pickup-ux` (dari `fix/upload-security`; belum di-commit/di-push)

**Diubah:**
- `src/lib/legal-config.ts` — konstanta `DEFAULT_PICKUP_LOCATION_NAME` ("Playforia Lantai 2 (Baby Shop by Netti)"), `pickupLocationName` di BusinessIdentity, helper `isConfiguredBusinessValue`, `getPickupServiceLabel`, `buildPickupOrderAddress` (alamat jalan hanya dari env bila terkonfigurasi).
- `src/app/checkout/page.tsx` — kartu info pickup (lokasi, alamat opsional, jam, Rp 0); voucher divalidasi ke `/api/storefront/voucher/validate` dengan debounce/abort; estimasi potongan dari data voucher BOS (`src/lib/voucher-display.ts`), bukan kode hardcoded; `FreeShippingProgress` hanya untuk voucher `FREE_SHIPPING` tervalidasi; grid kota/kode pos & lat/lng memakai `minmax(0, 1fr)`; payload PICKUP Rp 0 + alamat Playforia.
- `src/lib/voucher-display.ts` (baru) — estimasi tampilan diskon dari tipe/nilai voucher BOS; klien tidak mengirim nominal diskon.
- `src/components/FreeShippingProgress.tsx` — tanpa kode `GRATISONGKIR` dan tanpa klaim "Gratis Ongkir" penuh; threshold/cap/kode dari voucher BOS tervalidasi.
- `src/components/CartDrawer.tsx`, `src/app/keranjang/page.tsx`, `src/components/CatalogFilterShell.tsx` — target sentuh tombol tutup/qty/hapus ≥44px; progress subsidi hardcoded dihapus dari drawer.
- `src/components/FloatingPromoWidgets.tsx`, `src/lib/studio-store.ts` — default popup tanpa kode voucher fiktif dan tanpa janji voucher sambutan.
- `src/app/daftar/page.tsx`, `src/app/page.tsx` — hapus klaim/penyimpanan `NETTIWEB10` hardcoded; copy promo generik mengacu kanal resmi/BOS.
- `src/app/api/storefront/orders/route.ts` — alamat PICKUP memakai `buildPickupOrderAddress()`; ongkir tetap 0.
- `src/app/api/storefront/shipping/quote/route.ts` — label layanan PICKUP memakai `getPickupServiceLabel()`; jalur BOS REGULAR/INSTANT tidak berubah.
- `src/components/StoreFooter.tsx`, `src/app/kontak/page.tsx`, `src/app/tentang-kami/page.tsx`, `src/app/legal/refund-policy/page.tsx` — referensi pickup konsisten ke Playforia Lantai 2 + alamat env opsional + jam pickup; tidak ada alamat jalan yang dikarang.
- `src/app/layout.tsx` — render `MobileBottomNav` untuk semua halaman.
- `src/app/globals.css` — `padding-bottom` mobile `.main-content` 88px; offset `.sticky-mobile-cta` 64px + safe-area; target sentuh header/drawer/qty/chip ≥44px; sembunyikan badge/divider header checkout di <768px; Plus Jakarta Sans `salt/ss01/ss02` off + `font-variant-alternates: normal`; `tabular-nums` untuk harga/diskon/qty/subtotal; CSS kartu pickup.
- Test baru: `src/lib/legal-config.test.ts`, `src/lib/voucher-display.test.ts`, `src/lib/pickup-order-route.test.ts`.
- Dokumen: `STYLE.md`, `STORE_PICKUP_AND_BITESHIP.md`, `PROMO_DISCOUNT_AND_VOUCHER.md`, `ORDER_WEBHOOK_AND_STATUS.md`, `API_CONTRACTS.md`, `TESTING.md`, `STATE_AND_DECISIONS.md`.

**Verifikasi:**
- `npm run lint` → exit 0, 0 warning.
- `npx vitest run --pool=threads` → Test Files `1 failed | 10 passed (11)`; Tests `3 failed | 62 passed (65)`. Test baru pickup/voucher lulus semua (11/11); 3 kegagalan hanya baseline `studio-store.test.ts`.
- `npm run typecheck` → 3 error baseline `studio-store`/route studio saja; tidak ada error tsc baru. `npm run build` belum dijalankan (Fase 4).

**Status:** Selesai Fase 2; menunggu persetujuan Fase 3. Belum di-commit/di-push.

---

## 2026-12-19 — Fase 1: Keamanan Upload Banner & Auth Admin Fail-Closed

**Oleh:** Agen (sesuai persetujuan pengguna)

**Branch:** `fix/upload-security` (dari `main`, belum di-push)

**Diubah:**
- `src/app/api/admin/website/banners/upload/route.ts` — guard `Content-Length` (maks 5 MB + 512 KB overhead) sebelum `request.formData()`, error multipart `INVALID_MULTIPART` tanpa stack trace, cek ukuran file sebelum buffer, `limitInputPixels` 25 MP, pemetaan `IMAGE_TOO_LARGE`, validasi path output tetap di `public/banners/uploads`, dan parameter batas untuk jalur `removeWhiteBg`.
- `src/lib/logo-transparent.ts` — Sharp memakai `limitInputPixels`, resize output maks 1600×760/900×600, kompresi PNG optimal, downscale/palette fallback hingga output ≤2 MB.
- `src/lib/banner-schema.ts` — konstanta batas upload bersama (MIME JPG/PNG/WebP, 5 MB, 25 MP, batas request).
- `src/lib/banner-upload.ts` (baru) — preflight klien yang dapat diuji (MIME tanpa SVG, file kosong, ukuran).
- `src/components/admin/BannerCmsClient.tsx` — preflight sebelum request upload.
- `src/lib/auth-security.ts`, `src/lib/security.ts` — admin/upload fail-closed bila `WEBSITE_ADMIN_API_SECRET` tidak diset, termasuk development; `isAdminAuthRequired()` always true.
- `src/app/api/admin/auth/session/route.ts` — login tanpa secret mengembalikan 503 `AUTH_NOT_CONFIGURED` (bukan bypass dev).
- `src/lib/upload-security.test.ts` (baru), `src/lib/admin-auth-route.test.ts` (baru), `src/lib/auth-security.test.ts` — test regresi upload, path traversal, MIME palsu, >25 MP, `removeWhiteBg`, preflight, dan auth fail-closed.
- `vitest.config.ts` (baru) — alias `@` untuk test integration route.
- Dokumen `aturan/` terkait: `SECURITY.md`, `ADMIN_CMS_ROLES.md`, `ADMIN_2FA_AND_RBAC_SECURITY.md`, `UPLOAD_AND_XSS_CSP_SECURITY.md`, `MEDIA_ASSET_OPTIMIZATION.md`, `PERFORMANCE_BUDGET.md`, `DEBUG_PLAYBOOK.md`, `RELEASE_CHECKLIST.md`, `ENVIRONMENT_MATRIX.md`, `TESTING.md`, `STATE_AND_DECISIONS.md`.

**Verifikasi:**
- `npm run lint` → exit 0, 0 warning.
- `npx vitest run --pool=threads` → Test Files `1 failed | 7 passed (8)`; Tests `3 failed | 51 passed (54)`. Semua test baru lulus (upload 16/16; auth 9/9 termasuk route login); 3 kegagalan hanya baseline `src/lib/studio-store.test.ts` yang sengaja belum diperbaiki (Fase 4).
- `npm run typecheck` → 3 error baseline `studio/store` saja; tidak ada error tsc baru di luar baseline. `npm run build` belum dijalankan (Fase 4).

**Status:** Selesai Fase 1; menunggu persetujuan Fase 2.

---

## 2026-12-16 — Favicon: latar lingkaran putih (logo pink tetap)

**Oleh:** Agen (sesuai permintaan pengguna)

**Diubah:**
- `src/app/favicon.ico` (16/32/48) — mark logo resmi di atas **lingkaran putih**; luar lingkaran transparan.
- `src/app/icon.png` (512) — idem.
- `public/favicon-32x32.png` (32) — idem.
- `aturan/MEDIA_ASSET_OPTIMIZATION.md` — kebijakan ikon diperbarui (favicon berlatar lingkaran putih).
- Ikon Apple/PWA tetap latar putih opak (tidak diubah).

**Verifikasi:**
- Endpoint dev server 200 dan ukuran byte sesuai file baru: `/favicon.ico` 3987 B, `/favicon-32x32.png` 1250 B, `/icon.png` 61310 B.
- Diperiksa visual: garis pink logo di atas lingkaran putih.

**Status:** Selesai.
---

## 2026-12-16 — Ganti favicon/ikon: hapus latar lingkaran pink, pakai mark logo resmi

**Oleh:** Agen (sesuai permintaan pengguna)

**Diubah:**
- `src/app/favicon.ico` — dibuat ulang (ICO 16/32/48) dari mark logo resmi, latar transparan, tanpa lingkaran pink.
- `src/app/icon.png` (512) — mark logo di latar transparan.
- `public/favicon-32x32.png` (32) — mark logo di latar transparan.
- `src/app/apple-icon.png` (180), `public/apple-touch-icon.png` (180) — mark logo di latar putih opak.
- `public/icons/icon-192.png`, `public/icons/icon-512.png` — mark logo di latar putih opak.
- `aturan/MEDIA_ASSET_OPTIMIZATION.md` — menambahkan bagian kebijakan ikon & favicon.

**Sumber desain:** `public/brand/netti-logo-rect.png` (mark ibu–anak, garis pink). Tidak ada perubahan kode; `layout.tsx`/`manifest.ts` tetap memakai path yang sama.

**Verifikasi:**
- Semua endpoint ikon di dev server (port 3001) merespons 200 dengan ukuran byte sesuai file baru (`/favicon.ico`, `/favicon-32x32.png`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/apple-touch-icon.png`, `/icon.png`).
- Ikon baru diperiksa visual: garis pink di latar transparan/putih, tanpa lingkaran pink.

**Status:** Selesai.
---

## 2026-12-16 — Aturan untuk AI lain: wajib baca folder `aturan/` dahulu

**Oleh:** Agen (sesuai permintaan pengguna)

**Dibuat:**
- [`aturan/PROMPT-AI-LAIN.md`](../aturan/PROMPT-AI-LAIN.md) — aturan + template prompt (Indonesia & English) agar AI lain wajib membaca folder `aturan/` terlebih dahulu.

**Diubah:**
- [`aturan/README.md`](../aturan/README.md) — callout "WAJIB UNTUK SEMUA AI — BACA FOLDER aturan/ DAHULU" di bagian atas + tautan ke PROMPT-AI-LAIN.md.
- [`aturan/AGENTS.md`](../aturan/AGENTS.md) — bagian 0: kewajiban semua AI membaca `aturan/` dahulu, urutan baca, dan tautan ke template prompt.
- `log/PERUBAHAN.md` — entri ini (sekaligus merapikan separator `---` ganda).

**Verifikasi:**
- File baru & perubahan ditulis; judul/bagian dicek ulang.
- Tidak ada file di luar `aturan/`/`log/` yang diubah.

**Status:** Selesai.
---

## 2026-12-16 — Memindahkan seluruh dokumen .md proyek ke `aturan/` & menggabungkan duplikat

**Oleh:** Agen (sesuai permintaan pengguna)

**Dipindahkan & digabung:**
- `DESIGN.md` + `STYLE.md` (root) → digabung menjadi [`aturan/STYLE.md`](../aturan/STYLE.md) lengkap (deduplikasi; semua aturan asli dipertahankan).
- `AGENTS.md` (root) → aturan Next.js digabung ke [`aturan/AGENTS.md`](../aturan/AGENTS.md) bagian 6.
- `README.md` (root) → cara menjalankan lokal digabung ke [`aturan/README.md`](../aturan/README.md).
- `docs/TECHNICAL-PLAN.md` → dilampirkan (sebagai arsip) ke [`aturan/ARCHITECTURE.md`](../aturan/ARCHITECTURE.md).
- `SECURITY-ISOLATION-RUNBOOK.md` → dilampirkan ke [`aturan/SECURITY.md`](../aturan/SECURITY.md).
- `OPERATIONS-SPEND-ALERTS.md` → dipindahkan menjadi [`aturan/OPERATIONS-SPEND-ALERTS.md`](../aturan/OPERATIONS-SPEND-ALERTS.md).

**Dihapus dari root/docs:**
- `AGENTS.md`, `DESIGN.md`, `OPERATIONS-SPEND-ALERTS.md`, `README.md`, `SECURITY-ISOLATION-RUNBOOK.md`, `STYLE.md`, `docs/TECHNICAL-PLAN.md`, dan folder `docs/` (kosong).

**Dipertahankan di luar `aturan/`:**
- `log/PERUBAHAN.md` — log perubahan (sesuai permintaan awal).
- `.agents/skills/sea-ecommerce-ui/SKILL.md` — definisi skill yang dibaca harness; tidak dipindahkan agar skill tidak rusak (bukan dokumen proyek).

**Lain-lain:**
- Referensi antar-dokumen di `aturan/` diperbarui ke nama file internal (tidak lagi menunjuk `../DESIGN.md`, `../docs/...`, dll.).
- `aturan/README.md` mencatat asal penggabungan tiap dokumen.
- Catatan: `next dev` dapat membuat ulang `AGENTS.md` di root (perilaku bawaan Next); isinya cermin aturan di `aturan/AGENTS.md`.

**Verifikasi:**
- Daftar `.md` di luar `aturan/` (di luar node_modules/.next/.git): hanya `log/PERUBAHAN.md` dan `.agents/skills/sea-ecommerce-ui/SKILL.md`.
- Jumlah file di `aturan/`: 42 (40 dokumen + README + OPERATIONS-SPEND-ALERTS).
- `docs/` sudah dihapus; `git status --short` akan menunjukkan file root terhapus + folder `aturan/` & `log/` (untracked sebelumnya).

**Status:** Selesai.

---
## 2026-12-16 — Dokumentasi aturan lengkap (40 file) & deduplikasi

**Oleh:** Agen (sesuai permintaan pengguna)

**Dibuat di `aturan/`:**
- 40 file dokumentasi dari hasil analisis, sesuai 5 kategori permintaan:
  - Fondasi & Teknis Umum (15): ARCHITECTURE, CHANGELOG, STATE_AND_DECISIONS, STYLE, AGENTS, HANDOFF_PROTOCOL, DATABASE_SCHEMA, API_CONTRACTS, ENVIRONMENT_MATRIX, PERFORMANCE_BUDGET, CICD, TESTING, DEBUG_PLAYBOOK, ERROR_CODES, RELEASE_CHECKLIST.
  - Integrasi ALPOSIA & Omnichannel (5): ALPOSIA_BRIDGE_SYNC, CATALOG_AND_SKU_MAPPING, STOCK_BUFFER_AND_RESERVATION, ORDER_WEBHOOK_AND_STATUS, STORE_PICKUP_AND_BITESHIP.
  - Storefront, Checkout, Pembayaran & Loyalitas (6): STOREFRONT_UX_AND_LOADING, CHECKOUT_AND_MIDTRANS_NON_COD, AFFILIATE_REFERRAL_WALLET, LOYALTY_POINTS_AND_TIERS, PROMO_DISCOUNT_AND_VOUCHER, CUSTOMER_ACCOUNT_AND_HISTORY.
  - Admin Panel & CMS (5): ADMIN_CMS_ROLES, BANNER_AND_SLIDER_MANAGER, LAYOUT_AND_SECTION_BUILDER, FLASH_SALE_AND_CAMPAIGN_ADMIN, MEDIA_ASSET_OPTIMIZATION.
  - Keamanan (9): SECURITY, CUSTOMER_AUTH_AND_SESSION_SECURITY, ADMIN_2FA_AND_RBAC_SECURITY, MIDTRANS_AND_BITESHIP_WEBHOOK_SECURITY, ALPOSIA_SYNC_SIGNATURE_SECURITY, WALLET_AND_POINTS_ANTI_FRAUD, UPLOAD_AND_XSS_CSP_SECURITY, CHECKOUT_PRICE_TAMPER_GUARD, RATE_LIMIT_AND_BOT_PROTECTION.
- `aturan/README.md` — indeks seluruh dokumen + label status (✅/🟡/⛔).

**Dihapus (deduplikasi):**
- `aturan/ANALISIS-WORKSPACE.md` — isi dilebur ke ARCHITECTURE, STATE_AND_DECISIONS, API_CONTRACTS, SECURITY, TESTING, dll.
- `aturan/ATURAN-KERJA.md` — isi dilebur ke AGENTS.md, HANDOFF_PROTOCOL.md, STYLE.md.
- Catatan: `aturan/CHANGELOG.md` hanya penunjuk ke log ini (tidak menggandakan entri); `aturan/STYLE.md` ringkasan dari root `STYLE.md`/`DESIGN.md`.

**Fakta yang ditandai belum ada di repo:** auth pelanggan, 2FA/RBAC admin, loyalty points/tiers, wallet/komisi anti-fraud, modul admin flash sale. Webhook nyata Midtrans/Biteship & DB dikelola Netti BOS.

**Verifikasi:**
- Semua file ditulis & dihitung ulang: 40 file sesuai daftar + `README.md` (41 file) di `aturan/`.
- File duplikat di `aturan/` dihapus; `git status` diverifikasi.

**Status:** Selesai.

---

## 2026-12-16 — Analisis awal workspace & penyiapan folder aturan/log

**Oleh:** Agen (sesuai permintaan pengguna)

**Dibuat:**
- `aturan/` — folder hasil analisis dan aturan kerja
- `aturan/ANALISIS-WORKSPACE.md` — analisis lengkap workspace (arsitektur, stack, struktur, keamanan, desain, temuan verifikasi, rekomendasi)
- `aturan/ATURAN-KERJA.md` — aturan kerja turunan dari dokumen proyek + aturan penggunaan folder `aturan/` & `log/`
- `log/` — folder pencatatan perubahan
- `log/PERUBAHAN.md` — file log ini

**Dihapus:**
- `tsconfig.tsbuildinfo` (726 KB) — cache incremental TypeScript, sudah gitignored, dapat dibuat ulang otomatis. Alasan: file tidak perlu.
- `.env` (487 B) — salinan placeholder lama dari `.env.example` (`change-me-storefront-key`, `change-me-hmac-secret`, tanpa variabel Midtrans). `.env.local` sudah berisi konfigurasi nyata dan dibaca lebih dulu oleh Next.js. Alasan: duplikat tidak terpakai.

**Tidak dihapus (dipertahankan):**
- `.env.local` & `.env.example` — konfigurasi lokal aktif dan contoh terdokumentasi.
- `.next/`, `node_modules/`, `next-env.d.ts` — cache/dependency/tipe yang diregenerasi tetapi dipakai runtime & build.
- `public/banners/*`, logo, ikon, halaman legal — direferensikan kode/UI.

**Temuan penting saat analisis (belum diperbaiki, di luar cakupan tugas):**
- `npx tsc --noEmit` gagal 3 error tipe:
  - `src/app/api/admin/website/studio/route.ts:59` — `captureServerError("admin_studio_put", err)` memakai 2 argumen; signature meminta 1 objek.
  - `src/lib/studio-store.test.ts` — impor `DEFAULT_STUDIO_CONFIG` yang tidak ada dan field `welcomeCtaUrl` (seharusnya `welcomeModalCtaUrl`).
- `vitest run` (`--pool=threads`): 33 lulus, 3 gagal dari 36 test; semua kegagalan di `studio-store.test.ts` karena ekspektasi test basi.
- `npm run lint` dan `npm run build` belum dijalankan.

**Verifikasi:**
- `git status` sebelum perubahan: bersih.
- File yang dihapus semuanya berstatus ignored (bukan bagian repo terlacak), sehingga tidak menimbulkan diff git.
- Struktur folder & isi file diverifikasi dengan pembacaan ulang setelah penulisan.

**Status:** Selesai (analisis + folder + log); temuan tsc/test tercatat untuk tindak lanjut.

---

## Cara Menambah Entri

Salin template berikut di bagian paling atas (setelah baris pemisah) agar entri terbaru terlihat lebih dulu:

```markdown
## YYYY-MM-DD — <ringkasan singkat>

**Oleh:** <nama/agen>

**Diubah:**
- `path/file` — <apa & kenapa>

**Dihapus:**
- `path/file` — <alasan>

**Verifikasi:**
- <perintah> → <hasil>

**Status:** <Selesai / Sebagian / Gagal>
```
