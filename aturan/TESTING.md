# TESTING — website_netti

> Diperbarui: 2026-12-19.

## Framework
- **Vitest 5.1.2**, test di `src/lib/*.test.ts` (12 file saat ini; alias `@` lewat `vitest.config.ts`).
- Tidak ada Playwright/Cypress terpasang; belum ada test UI/E2E. Test route upload & login admin berbasis Vitest ada di `upload-security.test.ts` dan `admin-auth-route.test.ts`.

## File test & cakupan
| File | Fokus |
|---|---|
| `src/lib/security.test.ts` | Sanitasi URL/gambar, token, HMAC, prototype pollution |
| `src/lib/auth-security.test.ts` | Sesi admin, redirect aman, otorisasi |
| `src/lib/compliance.test.ts` | Consent, legal/config |
| `src/lib/reliability.test.ts` | Error tracker, redaksi, rate limit |
| `src/lib/format.test.ts` | Format IDR, status order/berat |
| `src/lib/studio-store.test.ts` | Skema studio (3 test gagal baseline) + model stok |
| `src/lib/upload-security.test.ts` | Guard upload: Content-Length, ukuran file, MIME/konten, SVG/GIF, traversal, >25 MP, removeWhiteBg, preflight klien |
| `src/lib/admin-auth-route.test.ts` | Login admin fail-closed tanpa secret |
| `src/lib/legal-config.test.ts` | Lokasi pickup Playforia Lantai 2, alamat order, nilai placeholder |
| `src/lib/voucher-display.test.ts` | Estimasi diskon dari data voucher BOS (free shipping/RP/persen), bukan kode hardcoded |
| `src/lib/pickup-order-route.test.ts` | Payload order PICKUP Rp 0 + alamat Playforia; quote PICKUP vs INSTANT BOS |
| `src/lib/catalog-cache.test.ts` | TTL + in-flight dedupe per filter katalog BOS |

## Status aktual (2026-12-19)
```text
npx vitest run --pool=threads
Test Files  1 failed | 11 passed (12)
Tests       3 failed | 63 passed (66)
```
3 kegagalan di `studio-store.test.ts`:
- impor `DEFAULT_STUDIO_CONFIG` yang tidak diekspor (tersedia `DEFAULT_STUDIO_SECTIONS`/`DEFAULT_STUDIO_POPUP`);
- field `welcomeCtaUrl` yang kini `welcomeModalCtaUrl`;
- payload test tanpa `popupConfig` akibat perubahan skema.

`tsc --noEmit` masih gagal 3 error baseline `studio-store` (lihat `DEBUG_PLAYBOOK.md`), tanpa error baru di luar baseline. `npm run lint` lulus (exit 0, 0 warning); `npm run build` belum dijalankan. Test pickup, voucher, header/positioning, dan catalog cache/dedupe lulus semua.

## Cara menjalankan
```bash
npm test
# Jika pool forks diblokir sandbox (spawn EPERM):
node node_modules/vitest/vitest.mjs run --pool=threads --no-file-parallelism
```

## Aturan menulis test
1. Test logika keamanan/validasi di `src/lib` (murni, tanpa jaringan).
2. Jangan memanggil BOS/Midtrans nyata; gunakan mock/fetch stub.
3. Setiap bug yang diperbaiki wajib punya test regresi.
4. Perbarui `studio-store.test.ts` agar mengikuti ekspor & field aktual — jangan menambah alias hanya untuk test bila API sengaja berubah.
5. Tambahkan skenario E2E manual (checkout → simulate PAID/EXPIRED → lacak) di `RELEASE_CHECKLIST.md` sampai tooling E2E ada.
