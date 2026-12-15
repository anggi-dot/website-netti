# Panduan Isolasi Keamanan Website `netti.id` vs ALPOSIA (`netti-bos`)

Dokumen ini menjelaskan arsitektur isolasi antara storefront publik **`netti.id`** (`website_netti`) dengan aplikasi ERP/POS internal **ALPOSIA** (`netti-bos`), sesuai 5 pilar keamanan:

---

## 1. Pemisahan Aplikasi & CMS Admin (Zero Blast Radius ke ALPOSIA)
- **Website Studio CMS** (pengaturan urutan section beranda, gradasi desktop, pop-up promo, dan banner editable) dipisahkan sepenuhnya ke proyek **`website_netti`**:
  - Layout & Pop-up Studio: `/admin/website/studio`
  - Banner Editable (Sharp WebP + Jadwal): `/admin/website/banners`
  - Login Admin Website Terpisah: `/admin/login` (session HMAC-SHA256 `HttpOnly` + `SameSite=Lax` + rate-limited)
- **ALPOSIA (`netti-bos`)** hanya menampilkan panel tautan keluar (*read-only link*) di menu Website, tanpa memuat kode builder/CMS atau memberi izin framing lintas-origin.
- `website_netti/next.config.ts` mengunci `X-Frame-Options: SAMEORIGIN` dan `Content-Security-Policy: frame-ancestors 'self'`.
- Konfigurasi layout & pop-up disimpan terisolasi di `website_netti/data/website-studio-config.json` (validasi ketat `Zod`, anti-prototype pollution, penulisan atomik via temp-file + rename).

---

## 2. Pemisahan Hak Akses Database (PostgreSQL Least-Privilege RBAC)
Dipisah menjadi 2 skrip SQL idempoten (prinsip *separation of duties* antara DBA superuser dan owner aplikasi):
1. `e:\Alposia\netti-bos\prisma\sql\01-superuser-roles-and-limits.sql` — dijalankan sekali sebagai superuser (`postgres`) untuk membuat role `netti_web_app` & `netti_backup_ro` beserta `CONNECTION LIMIT` dan timeout.
2. `e:\Alposia\netti-bos\prisma\sql\02-schema-isolation-atomic-locking-indexes.sql` — dijalankan oleh owner database (`DATABASE_URL` / Prisma) untuk membuat schema `website_cms`, view aman `public_catalog_v`, fungsi locking stok atomik, constraint non-negatif, indeks, dan grant least-privilege otomatis.

| Role Database | Tujuan | Batas Koneksi | Timeout | Hak Akses |
|---|---|---:|---|---|
| Role Owner ALPOSIA | POS Kasir, Pembelian, Akuntansi, HPP | Sesuai cluster | Default | Penuh pada schema `public` |
| `netti_web_app` | Runtime Website `netti.id` | **Maks 15** | `statement_timeout = 8s`, `idle_in_transaction = 10s`, `lock_timeout = 3s` | **HANYA** schema `website_cms`, view aman `website_cms.public_catalog_v` (tanpa HPP/supplier/staf), `WebsiteBanner`, `LegalAcceptanceRecord`, dan `EXECUTE` pada fungsi locking stok atomik |
| `netti_backup_ro` | Backup offline (`pg_dump`) | **Maks 2** | `default_transaction_read_only = on`, `15min` | `SELECT` read-only pada `public` & `website_cms` |

> **Perlindungan Data Sensitif:** `netti_web_app` memiliki **NOL akses** terhadap `StaffUser`, `StaffSession`, `CostRecord` (HPP), `Supplier`, `PurchaseOrder`, `CashierShift`, `OperatingExpense`, `CashBookEntry`, `JournalEntry`, `ChannelAccount` (token OAuth), maupun `Sale`. Jika website diretas, data keuangan & HPP ALPOSIA tetap terisolasi.

### Mengaktifkan Login Role di Produksi (jalankan sekali via `psql` sebagai superuser)
```sql
ALTER ROLE netti_web_app   WITH LOGIN PASSWORD '<ganti-password-acak-kuat-32-karakter>';
ALTER ROLE netti_backup_ro WITH LOGIN PASSWORD '<ganti-password-acak-kuat-32-karakter>';
```

---

## 3. Locking Stok Atomik (`SELECT ... FOR UPDATE` + Idempotency)
Mencegah *overselling* ketika pembeli di `netti.id` melakukan checkout bersamaan dengan transaksi kasir ALPOSIA di toko:

- **Invariant Engine:** Constraint `chk_stock_balance_non_negative CHECK ("quantity" >= 0)` pada `public."StockBalance"`.
- **Reservasi Atomik:**
  ```sql
  SELECT * FROM website_cms.reserve_sku_stock_atomic(
    'order-20261215-0001',   -- p_reservation_key (unik per pesanan, idempoten)
    '<location-uuid>'::uuid,
    '<sku-uuid>'::uuid,
    2                        -- jumlah dibeli
  );
  ```
  Menggunakan `SELECT ... FOR UPDATE` pada baris `StockBalance` yang spesifik + pencatatan idempoten di `website_cms.stock_reservation_ledger`. Pengiriman ulang request dengan `reservation_key` sama tidak akan memotong stok dua kali.
- **Rollback / Pembatalan Otomatis:**
  ```sql
  SELECT * FROM website_cms.release_sku_stock_atomic('order-20261215-0001');
  ```
  Mengembalikan stok secara atomik & idempoten jika pembayaran batal atau kedaluwarsa.

---

## 4. Indeks Performa & Pembatasan Koneksi
- Covering index `idx_stock_balance_sku_loc_qty` (`"skuId", "locationId" INCLUDE ("quantity")`) untuk cek stok & lock cepat.
- Indeks katalog & harga `idx_product_sale_status_cat_brand`, `idx_sku_product_lifecycle`, `idx_price_record_sku_channel_eff`.
- Indeks banner & kepatuhan `idx_website_banner_active_pos_order`, `idx_legal_acceptance_order_policy`, `idx_stock_res_ledger_sku_status`.
- Batas koneksi per-role (`CONNECTION LIMIT 15` untuk `netti_web_app`) menjamin lonjakan pengunjung website tidak akan menghabiskan slot koneksi kasir ALPOSIA.

---

## 5. Pencadangan & Pemulihan Offline (`pg_dump` + SHA-256)
Skrip berada di `e:\Alposia\netti-bos\scripts\`:

### A. Jalankan Backup Offline (kompresi custom level 9 + verifikasi TOC + SHA-256)
```powershell
powershell -ExecutionPolicy Bypass -File "e:\Alposia\netti-bos\scripts\backup-offline.ps1"
```
Dengan salinan langsung ke flashdisk/HDD eksternal (contoh drive `D:\NettiOfflineBackups`):
```powershell
powershell -ExecutionPolicy Bypass -File "e:\Alposia\netti-bos\scripts\backup-offline.ps1" -ExternalDrive "D:\NettiOfflineBackups" -RetentionCount 21
```

### B. Uji Pemulihan Aman (Dry-Run VerifyOnly — tidak menyentuh database live!)
```powershell
powershell -ExecutionPolicy Bypass -File "e:\Alposia\netti-bos\scripts\restore-offline.ps1" `
  -DumpFile "e:\Alposia\backups\offline\<nama_file>.dump" -VerifyOnly
```
Skrip wajib mencocokkan checksum `.sha256`, me-restore ke database sementara `netti_restore_verify`, menghitung baris tabel inti (`Product`, `Sku`, `StockBalance`, `Brand`), lalu menghapus kembali database sementara.

### C. Jadwalkan Backup Harian Otomatis di Windows Task Scheduler (tiap pukul 22:00 WIB)
```powershell
schtasks /Create /TN "ALPOSIA_Netti_Offline_Backup" /SC DAILY /ST 22:00 `
  /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"e:\Alposia\netti-bos\scripts\backup-offline.ps1\"" /F
```
