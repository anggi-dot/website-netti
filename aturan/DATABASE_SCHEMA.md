# DATABASE SCHEMA — website_netti

> Status: ⛔ Repo ini **tidak memiliki database sendiri**; skema dimiliki `netti-bos`. Dokumen ini merangkum apa yang terdokumentasi di runbook; **belum diverifikasi langsung ke DB**.

## Sumber
- `SECURITY.md` (RBAC, schema, fungsi stok, indeks)
- `STYLE.md` (penyebutan tabel Prisma `WebsiteBanner`)
- `ARCHITECTURE.md` (kontrak API, bukan DDL)

## Objek yang disebut (milik Netti BOS / PostgreSQL)
| Objek | Schema | Keterangan |
|---|---|---|
| `WebsiteBanner` | — | Banner CMS; kolom disebut: `position`, `isActive`, `sortOrder`, `startDate`, `endDate`. Diakses website lewat BOS API, bukan Prisma langsung |
| `LegalAcceptanceRecord` | — | Bukti persetujuan legal; indeks `orderId`, `userId`, `policyType, acceptedAt` |
| `website_cms.public_catalog_v` | `website_cms` | View katalog aman tanpa HPP/supplier/staf |
| `website_cms.stock_reservation_ledger` | `website_cms` | Ledger reservasi stok idempoten |
| `website_cms.reserve_sku_stock_atomic(...)` | `website_cms` | Fungsi reservasi atomik (`SELECT ... FOR UPDATE`) |
| `website_cms.release_sku_stock_atomic(...)` | `website_cms` | Fungsi pelepasan stok atomik |
| `public."StockBalance"` | `public` | Constraint `chk_stock_balance_non_negative CHECK ("quantity" >= 0)` |

## Role & hak akses (dari runbook)
- `netti_web_app`: akses hanya schema `website_cms`, view aman, `WebsiteBanner`, `LegalAcceptanceRecord`, dan `EXECUTE` fungsi stok; `CONNECTION LIMIT 15`; `statement_timeout=8s`, `idle_in_transaction=10s`, `lock_timeout=3s`.
- `netti_backup_ro`: read-only untuk backup; `CONNECTION LIMIT 2`; `default_transaction_read_only=on`.
- **Nol akses** ke `StaffUser`, `StaffSession`, `CostRecord` (HPP), `Supplier`, `PurchaseOrder`, `CashierShift`, `OperatingExpense`, `CashBookEntry`, `JournalEntry`, `ChannelAccount`, `Sale`.

## Indeks yang disebut
`WebsiteBanner(position, isActive, sortOrder)`, `WebsiteBanner(isActive, startDate, endDate)`, `LegalAcceptanceRecord(orderId)`, `LegalAcceptanceRecord(userId)`, `LegalAcceptanceRecord(policyType, acceptedAt)`, `idx_stock_balance_sku_loc_qty`, `idx_product_sale_status_cat_brand`, `idx_sku_product_lifecycle`, `idx_price_record_sku_channel_eff`, `idx_website_banner_active_pos_order`, `idx_legal_acceptance_order_policy`, `idx_stock_res_ledger_sku_status`.

## Di repo ini (bukan DB)
- `data/website-studio-config.json` — konfigurasi layout & popup Website Studio (Zod + tulis atomik temp→rename).
- `public/banners/uploads/` — file upload banner.
- Tidak ada `prisma/`, `migrations/`, atau koneksi PG di repo ini (sesuai prinsip D-02).

## Aturan
Perubahan skema dilakukan di `netti-bos` (di luar repo ini) dengan RBAC least-privilege; jangan menambah koneksi DB langsung ke website.
