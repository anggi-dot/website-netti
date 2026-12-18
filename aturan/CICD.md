# CI/CD — website_netti

> Status: ✅ Pipeline GitHub Actions tersedia di `.github/workflows/ci.yml` (ditambahkan Fase 4, 2026-12-19). Workflow belum dieksekusi di GitHub dari mesin lokal.

## Workflow CI (`.github/workflows/ci.yml`)
Trigger: `push` ke `main` dan semua `pull_request`. Node **24** (`actions/setup-node`), cache npm, `concurrency` membatalkan run lama.

Urutan gate dalam satu job `quality-gate`:
1. `npm ci`
2. `npm run lint` — 0 warning
3. `npm run typecheck` — `tsc --noEmit`
4. `npx vitest run --pool=threads` — 12 file / 66 test
5. `npm run build` — Next.js 16.5.1
6. `npx playwright install --with-deps chromium`
7. `npm run test:e2e` — Playwright 390×844 & 1440×900 dengan mock BOS lokal (`e2e/mock-bos-server.mjs`) dan env dummy di `playwright.config.ts`
8. Upload artifact `playwright-report/` bila gagal.

Env dummy E2E diatur di `playwright.config.ts` (bukan `.env` asli): `NETTI_BOS_API_URL=http://127.0.0.1:3100`, `NETTI_BOS_API_KEY`, `NETTI_BOS_HMAC_SECRET`, `WEBSITE_ADMIN_API_SECRET`, `MIDTRANS_MODE=sandbox`.

## Scripts (`package.json`)
```json
"scripts": {
  "dev": "next dev --hostname 0.0.0.0 --port 3001",
  "build": "next build",
  "start": "next start --hostname 127.0.0.1 --port 3001",
  "typecheck": "tsc --noEmit",
  "lint": "eslint src --max-warnings 0",
  "test": "vitest run",
  "test:e2e": "playwright test",
  "check": "npm run lint && npm run typecheck && npm run test && npm run build"
}
```
Node engine: `>=24.0.0 <25`.

## Verifikasi lokal (Fase 4)
- `npm run lint` → lulus.
- `npm run typecheck` → lulus.
- `npx vitest run --pool=threads` → 12 files, 66 tests lulus.
- `npm run build` → sukses.
- `npm run test:e2e` → 6 passed (mobile-390 + desktop-1440).

## Deployment (mengacu dokumen)
- Opsi disebut di OPS: Vercel / Cloud Run / reverse proxy. Run lokal: `dev` port 3001 (BOS di 3000).
- `allowedDevOrigins` di `next.config.ts` berisi IP LAN `192.168.1.37` — sesuaikan per lingkungan.
- Admin CMS menulis file di `public/banners/uploads` dan `data/` → butuh filesystem persisten; serverless read-only tidak cocok tanpa storage eksternal.
- Cache/optimasi: pastikan env `TRUST_PROXY_HEADERS`, `TRUSTED_PROXY_HOPS`, Upstash, `WEBSITE_ADMIN_API_SECRET`, `MIDTRANS_MODE=production`.

## Aturan
- Jangan commit `.env.local` / rahasia.
- Jalankan `npm run check` sebelum rilis.
- Catat perubahan pipeline di `../log/PERUBAHAN.md`.
