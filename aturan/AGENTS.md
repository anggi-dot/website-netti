# AGENTS — Aturan Kerja Agen di website_netti

> Wajib dibaca sebelum mengubah apa pun. Dokumen sumber proyek telah dipindahkan/digabung ke folder `aturan/` pada 2026-12-16: desain di `STYLE.md`, rencana teknis di `ARCHITECTURE.md`, runbook keamanan di `SECURITY.md`, operasional di `OPERATIONS-SPEND-ALERTS.md`.

## 0. WAJIB UNTUK SEMUA AI (termasuk AI lain) — BACA FOLDER `aturan/` DAHULU

- **Sebelum menjawab, menganalisis, atau mengubah file apa pun, baca folder `aturan/` terlebih dahulu.** Ini wajib untuk agen ini maupun AI lain yang kelak dipakai di workspace ini.
- Urutan minimum: `README.md` → `AGENTS.md` (dokumen ini) → `STATE_AND_DECISIONS.md` → `ARCHITECTURE.md` → dokumen sesuai tugas (UI: `STYLE.md`; API: `API_CONTRACTS.md`; keamanan: `SECURITY.md`; rilis: `TESTING.md`/`RELEASE_CHECKLIST.md`).
- Setelah membaca, ringkas pemahaman dan sebutkan file yang akan diubah sebelum mengeksekusi.
- Template prompt siap tempel untuk AI lain: [`PROMPT-AI-LAIN.md`](PROMPT-AI-LAIN.md).
- Setiap perubahan wajib dicatat di `../log/PERUBAHAN.md`.

## 1. Urutan baca
1. Dokumen ini + `STATE_AND_DECISIONS.md`.
2. `ARCHITECTURE.md`, `API_CONTRACTS.md`, `SECURITY.md`.
3. Untuk UI: `STYLE.md` (gabungan DESIGN + STYLE), skill `sea-ecommerce-ui` (`.agents/skills/sea-ecommerce-ui/SKILL.md`).
4. Untuk Next.js: baca panduan relevan di `node_modules/next/dist/docs/` — Next 16 berbeda dari versi lama.
5. Untuk perubahan: `../log/PERUBAHAN.md` untuk riwayat.

## 2. Aturan wajib
- **Jangan akses DB POS langsung.** Semua data via BFF `/api/storefront/*` → `src/lib/bos-client.ts`.
- **Rahasia server-only**: `NETTI_BOS_API_KEY`, `NETTI_BOS_HMAC_SECRET`, `MIDTRANS_SERVER_KEY`, `WEBSITE_ADMIN_API_SECRET`, token Upstash. Jangan pernah `NEXT_PUBLIC_`.
- **Zero HPP leak**: jangan meneruskan `hpp`, `costRecord`, `margin`, `supplier` ke DTO/UI.
- **Fail-closed & zero data fiktif**. Jangan tampilkan data karangan.
- **Validasi** semua input baru dengan Zod; jangan percaya harga/total/poin dari klien; jaga prototype pollution.
- **Error** lewat `captureServerError({ area, message, meta })` (satu objek!) agar PII tersensor. Jangan log rahasia.
- **Rate limit** bucket yang sesuai untuk endpoint publik/berisiko.
- **URL** dari input divalidasi (`sanitizeClientHref`, `resolveSafeRedirectTarget`).
- **UI** ikuti token & motion di `STYLE.md`; tanpa emoji mentah; tanpa data fiktif; tanpa drag-drop di halaman pembeli.
- **Jangan hapus file yang direferensikan kode** (aset, legal, env lokal). Konfirmasi untuk penghapusan besar.

## 3. Verifikasi sebelum selesai
```bash
npm run typecheck        # atau npx tsc --noEmit
npm run lint
npm test                 # di sandbox: node node_modules/vitest/vitest.mjs run --pool=threads --no-file-parallelism
npm run build            # bila menyentuh route/SSR
```
Catat hasil nyata (perintah + output) ke log. Jangan mengklaim lulus tanpa menjalankan.

## 4. Logging & serah terima
- Setiap perubahan dicatat di `../log/PERUBAHAN.md`.
- Serah terima mengikuti `HANDOFF_PROTOCOL.md`.
- Utang teknis yang diketahui (lihat `STATE_AND_DECISIONS.md`) jangan disembunyikan.

## 5. Catatan lingkungan
- Di sandbox Windows, `workspace-write` dapat gagal `SetNamedSecurityInfoW Win32 5`; perlu akses penuh untuk menulis.
- Vitest forks pool dapat gagal `EPERM`; gunakan `--pool=threads`.
- `npm run check` saat ini **belum hijau** (lihat `TESTING.md`).


---

## 6. Aturan Next.js (digabung dari `AGENTS.md` root, 2026-12-16)

> Blok di bawah awalnya berada di `AGENTS.md` root dan ditulis ulang otomatis oleh `next dev`. Root `AGENTS.md` telah dipindahkan ke sini sesuai permintaan; jika `next dev`/build membuatnya kembali, perlakukan sebagai cermin aturan ini.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
