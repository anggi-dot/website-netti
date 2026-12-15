# Website Toko (Storefront) — Baby Shop by Netti

Storefront *Direct-to-Consumer* resmi untuk **Baby Shop by Netti** (*Caring for Every Step*), terpisah dari ruang kerja internal Netti BOS dan terintegrasi melalui **Website Connector REST API**.

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` dan isi kredensial Website Connector dari Netti BOS:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependensi:
   ```bash
   npm install
   ```
3. Jalankan server pengembangan (port `3001` agar tidak bentrok dengan Netti BOS di `3000`):
   ```bash
   npm run dev
   ```
4. Verifikasi kualitas kode & build produksi:
   ```bash
   npm run check
   ```

## Dokumentasi
- Rencana Teknis & Arsitektur: [`docs/TECHNICAL-PLAN.md`](docs/TECHNICAL-PLAN.md)
