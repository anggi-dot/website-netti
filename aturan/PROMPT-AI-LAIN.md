# PROMPT UNTUK AI LAIN — Wajib Baca Folder `aturan/` Dahulu

> Dibuat: 2026-12-16. Dokumen ini berisi aturan + template prompt siap pakai agar **AI apa pun** (ChatGPT, Claude, Gemini, Cursor, Codex, Copilot, dll.) yang bekerja di workspace ini membaca folder `aturan/` terlebih dahulu sebelum melakukan apa pun.

## Aturan utama (berlaku untuk semua AI)

1. **Sebelum menjawab, menganalisis, atau mengubah file apa pun**, AI WAJIB membaca folder `aturan/` terlebih dahulu.
2. Urutan baca minimum:
   1. `aturan/README.md` — indeks & status dokumen
   2. `aturan/AGENTS.md` — aturan kerja wajib
   3. `aturan/STATE_AND_DECISIONS.md` — keputusan arsitektur & utang teknis
   4. `aturan/ARCHITECTURE.md` — arsitektur & alur data
   5. Dokumen lain sesuai tugas:
      - UI/desain → `aturan/STYLE.md`
      - Integrasi BOS/API → `aturan/API_CONTRACTS.md`, `aturan/ALPOSIA_BRIDGE_SYNC.md`, `aturan/CHECKOUT_AND_MIDTRANS_NON_COD.md`
      - Keamanan → `aturan/SECURITY.md` + dokumen keamanan terkait
      - Testing/rilis → `aturan/TESTING.md`, `aturan/RELEASE_CHECKLIST.md`
      - Riwayat perubahan → `log/PERUBAHAN.md`
3. Setelah membaca, AI harus **meringkas pemahaman singkat** dan menyebutkan file yang akan diubah sebelum mengeksekusi perubahan.
4. Semua aturan di `aturan/AGENTS.md` berlaku: rahasia server-only, zero-HPP, fail-closed, validasi Zod, rate limit, zero data fiktif, token desain terkunci, verifikasi sebelum selesai.
5. **Setiap perubahan wajib dicatat di `log/PERUBAHAN.md`** (format di file tersebut).
6. Jangan mengubah atau menghapus file yang direferensikan kode tanpa alasan kuat; jangan menaruh rahasia di dokumen/log.

## Template prompt siap tempel (Bahasa Indonesia)

```text
Sebelum melakukan apa pun (menjawab, menganalisis, atau mengubah file), WAJIB baca folder `aturan/` terlebih dahulu.
Mulai dari `aturan/README.md`, lalu `aturan/AGENTS.md`, `aturan/STATE_AND_DECISIONS.md`, `aturan/ARCHITECTURE.md`, dan dokumen lain di folder `aturan/` yang relevan dengan tugas ini.
Ikuti semua aturan di dalamnya. Jangan mengubah kode/file sebelum selesai membaca.
Setelah membaca, ringkas pemahamanmu dan sebutkan file yang akan diubah, lalu tunggu instruksi saya.
Setiap perubahan wajib dicatat di `log/PERUBAHAN.md`.
```

## Template prompt (English)

```text
Before doing anything (answering, analyzing, or modifying files), you MUST first read the `aturan/` folder.
Start with `aturan/README.md`, then `aturan/AGENTS.md`, `aturan/STATE_AND_DECISIONS.md`, `aturan/ARCHITECTURE.md`, and any other relevant file in `aturan/`.
Follow every rule in those documents. Do not modify any code/files until you have finished reading.
After reading, summarize your understanding and list the files you plan to change, then wait for my instruction.
Every change must be recorded in `log/PERUBAHAN.md`.
```

## Contoh pemakaian
- **Chat AI (ChatGPT/Claude/Gemini):** tempel template prompt di atas pada pesan pertama; jika AI bisa membaca file, beri akses ke folder ini; jika tidak, unggah file `aturan/README.md` + `aturan/AGENTS.md` + dokumen terkait.
- **IDE/CLI agent (Cursor, Codex, Copilot, dll.):** tempel template prompt di atas ke custom instructions/rules atau pesan pertama. Pastikan workspace mencakup folder `aturan/`.
- **Menyuruh AI lain mengerjakan tugas spesifik:** tambahkan kalimat: "Baca dulu `aturan/` sebelum menjawab — ini aturan wajib."

## Catatan
- Aturan ini juga tertulis di bagian paling atas `aturan/README.md` dan bagian 0 `aturan/AGENTS.md`.
- Root `AGENTS.md` sengaja tidak dibuat ulang (semua dokumen proyek sudah dikumpulkan di `aturan/`); `next dev` dapat membuatnya ulang secara otomatis untuk aturan Next.js.
