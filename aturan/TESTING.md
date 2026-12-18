# TESTING — website_netti

> Diperbarui: 2026-12-19.

## Framework
- **Vitest 5.1.2**, test unit di `src/lib/*.test.ts` (14 file; alias `@` lewat `vitest.config.ts`; `include: ["src/**/*.test.ts"]` agar spec Playwright tidak ikut).
- **Playwright 1.66.1** (`@playwright/test`) untuk E2E di `e2e/storefront.spec.ts`; proyek `mobile-390` (390×844) dan `desktop-1440` (1440×900). Mock BOS lokal `e2e/mock-bos-server.mjs` dan env dummy diatur di `playwright.config.ts` (tidak membaca `.env` asli).
- `npm run test:e2e` menjalankan Playwright; `playwright.config.ts` menjalankan mock BOS port 3100 + `next start` port 3001 (butuh `npm run build` lebih dulu).

## File test & cakupan
| File | Fokus |
|---|---|
| `src/lib/security.test.ts` | Sanitasi URL/gambar, token, HMAC, prototype pollution |
| `src/lib/auth-security.test.ts` | Sesi admin, redirect aman, otorisasi |
| `src/lib/compliance.test.ts` | Consent, legal/config |
| `src/lib/reliability.test.ts` | Error tracker, redaksi, rate limit |
| `src/lib/format.test.ts` | Format IDR, status order/berat |
| `src/lib/studio-store.test.ts` | Skema studio (5 test) + model stok |
| `src/lib/upload-security.test.ts` | Guard upload: Content-Length, ukuran file, MIME/konten, SVG/GIF, traversal, >25 MP, removeWhiteBg, preflight klien |
| `src/lib/admin-auth-route.test.ts` | Login admin fail-closed tanpa secret |
| `src/lib/legal-config.test.ts` | Lokasi pickup Playforia Lantai 2, alamat order, nilai placeholder |
| `src/lib/voucher-display.test.ts` | Estimasi diskon dari data voucher BOS (free shipping/RP/persen), bukan kode hardcoded |
| `src/lib/pickup-order-route.test.ts` | Payload order PICKUP Rp 0 + alamat Playforia; quote PICKUP vs INSTANT BOS |
| `src/lib/catalog-cache.test.ts` | TTL + in-flight dedupe per filter katalog BOS |
| `src/lib/banner-asset-cleanup.test.ts` | Verifikasi path upload, cleanup file yatim, fallback/shared/traversal dilewati |
| `src/lib/referral-links.test.ts` | Sanitasi alias referral (NFKC/lowercase/regex), link `https://netti.id/?ref=`, anti-XSS, panjang 3–32 |
| `e2e/storefront.spec.ts` | Overflow 390/1440, header checkout, grid checkout, logo scroll GPU-only, MobileBottomNav, pickup Playforia + Rp 0, validasi voucher via API, sticky CTA vs bottom nav |

## Status aktual (2026-12-19)
```text
npm run design:lint                  # exit 0 (0 errors, 8 warnings orphaned-tokens)
npm run lint                         # exit 0, 0 warning
npm run typecheck                    # exit 0
npx vitest run --pool=threads        # 14 files, 73 tests, semua lulus
npm run build                        # sukses (Next.js 16.5.1, 33 halaman)
npm run test:e2e                     # 8 passed (mobile-390 + desktop-1440)
```
Catatan:
- 3 error baseline `studio route`/`studio-store.test.ts` sudah diperbaiki di Fase 4 (`captureServerError` satu objek; test memakai `DEFAULT_STUDIO_SECTIONS`/`DEFAULT_STUDIO_POPUP` dan `welcomeModalCtaUrl`).
- E2E memakai mock BOS lokal sehingga deterministik; belum menggantikan uji manual dengan BOS/Midtrans produksi di `RELEASE_CHECKLIST.md`.
- `npm run build` berhasil di Windows lokal (33 halaman setelah `/mitra-referral`); CI GitHub Actions belum dieksekusi dari mesin ini.
- Panel `/mitra-referral`, unavailable state loyalty `/member`, dan status sinkronisasi CMS diuji di E2E 390/1440; angka klik/konversi/komisi/poin belum diuji karena endpoint BOS belum tersedia.

## Cara menjalankan
```bash
npm test
# Jika pool forks diblokir sandbox (spawn EPERM):
node node_modules/vitest/vitest.mjs run --pool=threads --no-file-parallelism

npm run test:e2e
# Browser Playwright (sekali): npx playwright install chromium
```

## Aturan menulis test
1. Test logika keamanan/validasi di `src/lib` (murni, tanpa jaringan).
2. Jangan memanggil BOS/Midtrans nyata; gunakan mock/fetch stub.
3. Setiap bug yang diperbaiki wajib punya test regresi.
4. Perbarui `studio-store.test.ts` agar mengikuti ekspor & field aktual — jangan menambah alias hanya untuk test bila API sengaja berubah.
5. Skenario E2E dengan BOS asli (checkout → simulate PAID/EXPIRED → lacak, admin CMS) tetap ada di `RELEASE_CHECKLIST.md`; suite Playwright saat ini memakai mock BOS.
