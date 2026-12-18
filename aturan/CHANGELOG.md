# CHANGELOG — website_netti

> **Sumber resmi perubahan ada di [`../log/PERUBAHAN.md`](../log/PERUBAHAN.md).** File ini hanya ringkasan/penunjuk agar tidak terjadi duplikasi catatan.

## Aturan
- Setiap perubahan workspace dicatat di `log/PERUBAHAN.md` (bukan di sini).
- Entri baru ditambahkan di bagian atas log; entri lama tidak dihapus.
- Jangan menulis nilai rahasia (token/password) ke log.

## Ringkasan 2026-12-16
- Analisis awal workspace + pembuatan folder `aturan/` dan `log/`.
- Penghapusan file tidak perlu: `.env` (placeholder lama) dan `tsconfig.tsbuildinfo` (cache).
- Pembuatan set dokumentasi `aturan/` (40 file) dari hasil analisis; `ANALISIS-WORKSPACE.md` & `ATURAN-KERJA.md` dilebur/dihapus karena duplikat.
- Temuan belum diperbaiki: 3 error `tsc` (route studio & test studio-store), 3 test gagal.

Lihat detail di [`../log/PERUBAHAN.md`](../log/PERUBAHAN.md).
