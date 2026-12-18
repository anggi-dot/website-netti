# SECURITY — website_netti

> Status: ✅ Kontrol utama terpasang di kode. Diperbarui: 2026-12-19. Sumber: `src/lib/security.ts`, `auth-security.ts`, `rate-limit.ts`, `error-tracker.ts`, `next.config.ts`, dan lampiran "Panduan Isolasi Keamanan Lengkap" di bawah.

## Model ancaman & batas kepercayaan
- Browser **tidak tepercaya**; semua harga/diskon/total/stok diputuskan BOS.
- Website **tidak punya akses DB POS**; data lewat BOS API dengan key + HMAC.
- Admin CMS menggunakan secret terpisah dari ALPOSIA (`WEBSITE_ADMIN_API_SECRET`).
- Rahasia server-only tidak pernah dikirim ke klien (`NEXT_PUBLIC_` hanya info publik).

## Kontrol yang terpasang
| Area | Kontrol |
|---|---|
| Secret & kripto | CSPRNG token, `timingSafeStringEqual` (SHA-256 + timingSafeEqual), HMAC-SHA256 request, verifikasi webhook Midtrans SHA-512, max drift 300s |
| Input | Zod `.strict()`, `parseSafeJsonBody` batas ukuran, deteksi prototype pollution (`__proto__`, `constructor`, `prototype`), regex linear-time (anti ReDoS) |
| URL | `sanitizeClientHref`, `sanitizeImageUrl`, `resolveSafeRedirectTarget` (tolak `//`, backslash, `javascript:`, `data:`, control char) |
| Admin | Cookie `netti_admin_session` HttpOnly/SameSite=Lax/Secure(prod), HMAC, TTL 8 jam, role ADMIN; fail-closed di semua environment bila `WEBSITE_ADMIN_API_SECRET` tidak diset; rate limit login |
| Rate limit | 10 bucket, identitas klien aman terhadap spoof XFF, Upstash + failover memory |
| Header | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, CSP `frame-ancestors 'self'`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` |
| Upload | Auth admin, rate limit, `Content-Length` guard sebelum multipart parse, batas 5 MB & 25 MP, Sharp verifikasi format, resize, WebP, nama acak, jalur `removeWhiteBg` dibatasi 2 MB & dimensi output |
| Error | `captureServerError` meredaksi key sensitif (secret/token/cookie/signature/whatsapp/email/address/card/cvv…); webhook HTTPS |
| Data | Zero-HPP DTO; fail-closed; legal consent + versi kebijakan; cookie referral HttpOnly 14 hari |
| DB | Role `netti_web_app` least-privilege, tanpa akses tabel sensitif; stok atomik + ledger |

## Yang belum / keterbatasan
- CSP hanya `frame-ancestors`; belum ada CSP penuh (script/style/img/frame).
- Admin belum 2FA, belum RBAC multi-pengguna, belum audit log server-side.
- Pelanggan belum punya autentikasi/sesi.
- `images.unoptimized: true` dipertahankan; wildcard `https://**` dihapus, `remotePatterns` hanya local BOS `/storefront-assets/**`.
- Tanpa `WEBSITE_ADMIN_API_SECRET`, akses admin/upload ditolak di semua mode (fail-closed), termasuk development.
- Tidak ada manajemen/pencabutan sesi (cookie valid sampai exp).
- `npm run check` belum hijau (3 error tsc) — risiko regresi.

## Aturan keamanan
- Jangan melemahkan validasi/otosentikasi tanpa keputusan & catatan.
- Rahasia tidak ditulis di dokumen/log; gunakan placeholder.
- Setiap celah: perbaiki + tambah test regresi + catat di `../log/PERUBAHAN.md`.
- Detail per topik ada di file-file keamanan lain di folder ini.


---

## Lampiran: Panduan Isolasi Keamanan Website netti.id vs ALPOSIA (netti-bos)

> Dipindahkan dari `SECURITY-ISOLATION-RUNBOOK.md` ke lampiran ini pada 2026-12-16. Detail skema & operasionalnya juga dirujuk di `DATABASE_SCHEMA.md`, `STOCK_BUFFER_AND_RESERVATION.md`, dan `RELEASE_CHECKLIST.md`.

Dokumen ini menjelaskan arsitektur isolasi antara storefront publik **`netti.id`** (`website_netti`) dengan aplikasi ERP/POS internal **ALPOSIA** (`netti-bos`), sesuai 5 pilar keamanan:

---

### 1. Pemisahan Aplikasi & CMS Admin (Zero Blast Radius ke ALPOSIA)
- **Website Studio CMS** (pengaturan urutan section beranda, gradasi desktop, pop-up promo, dan banner editable) dipisahkan sepenuhnya ke proyek **`website_netti`**:
  - Layout & Pop-up Studio: `/admin/website/studio`
  - Banner Editable (Sharp WebP + Jadwal): `/admin/website/banners`
  - Login Admin Website Terpisah: `/admin/login` (session HMAC-SHA256 `HttpOnly` + `SameSite=Lax` + rate-limited)
- **ALPOSIA (`netti-bos`)** hanya menampilkan panel tautan keluar (*read-only link*) di menu Website, tanpa memuat kode builder/CMS atau memberi izin framing lintas-origin.
- `website_netti/next.config.ts` mengunci `X-Frame-Options: SAMEORIGIN` dan `Content-Security-Policy: frame-ancestors 'self'`.
- Konfigurasi layout & pop-up disimpan terisolasi di `website_netti/data/website-studio-config.json` (validasi ketat `Zod`, anti-prototype pollution, penulisan atomik via temp-file + rename).

---

### 2. Pemisahan Hak Akses Database (PostgreSQL Least-Privilege RBAC)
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

### 3. Locking Stok Atomik (`SELECT ... FOR UPDATE` + Idempotency)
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

### 4. Indeks Performa & Pembatasan Koneksi
- Covering index `idx_stock_balance_sku_loc_qty` (`"skuId", "locationId" INCLUDE ("quantity")`) untuk cek stok & lock cepat.
- Indeks katalog & harga `idx_product_sale_status_cat_brand`, `idx_sku_product_lifecycle`, `idx_price_record_sku_channel_eff`.
- Indeks banner & kepatuhan `idx_website_banner_active_pos_order`, `idx_legal_acceptance_order_policy`, `idx_stock_res_ledger_sku_status`.
- Batas koneksi per-role (`CONNECTION LIMIT 15` untuk `netti_web_app`) menjamin lonjakan pengunjung website tidak akan menghabiskan slot koneksi kasir ALPOSIA.

---

### 5. Pencadangan & Pemulihan Offline (`pg_dump` + SHA-256)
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
