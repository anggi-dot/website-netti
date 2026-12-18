# CI/CD — website_netti

> Status: ⛔ **Belum ada pipeline CI** (tidak ada `.github/workflows`, `.gitlab-ci.yml`, dsb.) per 2026-12-16.

## Yang tersedia saat ini
`package.json`:
```json
"scripts": {
  "dev": "next dev --hostname 0.0.0.0 --port 3001",
  "build": "next build",
  "start": "next start --hostname 127.0.0.1 --port 3001",
  "typecheck": "tsc --noEmit",
  "lint": "eslint src --max-warnings 0",
  "test": "vitest run",
  "check": "npm run lint && npm run typecheck && npm run test && npm run build"
}
```
Node engine: `>=24.0.0 <25`.

## Pipeline minimum yang disarankan
1. `npm ci` (gunakan `package-lock.json`).
2. `npm run lint` — maksimal 0 warning.
3. `npm run typecheck` — **saat ini gagal 3 error**, wajib diperbaiki dulu.
4. `npm test` — CI Linux seharusnya tidak terkena `EPERM` forks; jika terkena gunakan `--pool=threads`.
5. `npm run build` dengan env dummy yang valid (tanpa secret asli).
6. Guard: pastikan tidak ada secret di `NEXT_PUBLIC_`; tidak ada `console.log` data sensitif; `git diff --exit-code`.

## Deployment (mengacu dokumen)
- Opsi disebut di OPS: Vercel / Cloud Run / reverse proxy. Run lokal: `dev` port 3001 (BOS di 3000).
- `allowedDevOrigins` di `next.config.ts` berisi IP LAN `192.168.1.37` — sesuaikan per lingkungan.
- Admin CMS menulis file di `public/banners/uploads` dan `data/` → butuh filesystem persisten; serverless read-only tidak cocok tanpa storage eksternal.
- Cache/optimasi: pastikan env `TRUST_PROXY_HEADERS`, `TRUSTED_PROXY_HOPS`, Upstash, `WEBSITE_ADMIN_API_SECRET`, `MIDTRANS_MODE=production`.

## Aturan
- Jangan commit `.env.local` / rahasia.
- Jalankan `npm run check` sebelum rilis (setelah 3 error diperbaiki).
- Catat perubahan pipeline di `../log/PERUBAHAN.md`.
