# TESTING — website_netti

> Diperbarui: 2026-12-16.

## Framework
- **Vitest 5.1.2**, test di `src/lib/*.test.ts` (6 file saat ini).
- Tidak ada Playwright/Cypress terpasang; tidak ada test route/UI otomatis.

## File test & cakupan
| File | Fokus |
|---|---|
| `src/lib/security.test.ts` | Sanitasi URL/gambar, token, HMAC, prototype pollution |
| `src/lib/auth-security.test.ts` | Sesi admin, redirect aman, otorisasi |
| `src/lib/compliance.test.ts` | Consent, legal/config |
| `src/lib/reliability.test.ts` | Error tracker, redaksi, rate limit |
| `src/lib/format.test.ts` | Format IDR, status order/berat |
| `src/lib/studio-store.test.ts` | Skema studio (3 test gagal) + model stok |

## Status aktual (2026-12-16)
```text
node node_modules/vitest/vitest.mjs run --pool=threads --no-file-parallelism
Test Files  1 failed | 5 passed (6)
Tests       3 failed | 33 passed (36)
```
3 kegagalan di `studio-store.test.ts`:
- impor `DEFAULT_STUDIO_CONFIG` yang tidak diekspor (tersedia `DEFAULT_STUDIO_SECTIONS`/`DEFAULT_STUDIO_POPUP`);
- field `welcomeCtaUrl` yang kini `welcomeModalCtaUrl`;
- payload test tanpa `popupConfig` akibat perubahan skema.

`tsc --noEmit` gagal 3 error (lihat `DEBUG_PLAYBOOK.md`). `npm run lint`/`build` belum dijalankan.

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
