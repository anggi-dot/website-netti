# website_netti — Dokumentasi, Aturan & Analisis

Storefront *Direct-to-Consumer* resmi untuk **Baby Shop by Netti** (*Caring for Every Step*), terpisah dari ruang kerja internal Netti BOS dan terintegrasi melalui **Website Connector REST API**.

Seluruh dokumen analisis, aturan, dan panduan proyek kini berada di folder **`aturan/`** ini (dipindahkan/digabung dari root & `docs/` pada 2026-12-16). Folder `log/` tetap berisi catatan perubahan.

> ## ⚠️ WAJIB UNTUK SEMUA AI — BACA FOLDER `aturan/` DAHULU
> Sebelum menjawab, menganalisis, atau mengubah apa pun, **baca folder `aturan/` terlebih dahulu** — mulai dari `README.md` (file ini), lalu `AGENTS.md`, `STATE_AND_DECISIONS.md`, dan dokumen sesuai tugas. Template prompt siap tempel untuk AI lain: [`PROMPT-AI-LAIN.md`](PROMPT-AI-LAIN.md).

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

> Catatan: `npm run check` belum hijau saat ini (3 error `tsc` + 3 test `studio-store` gagal) — lihat [TESTING.md](TESTING.md) dan [STATE_AND_DECISIONS.md](STATE_AND_DECISIONS.md).

## Status label
## Status label
- ✅ ada & terpasang di repo
- 🟡 sebagian / ada di repo tetapi utama di BOS
- ⛔ belum ada di repo (milik BOS atau rencana)

## Fondasi & Teknis Umum
| File | Isi |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Arsitektur, stack, alur BFF |
| [CHANGELOG.md](CHANGELOG.md) | Penunjuk ke `../log/PERUBAHAN.md` |
| [STATE_AND_DECISIONS.md](STATE_AND_DECISIONS.md) | Keputusan (ADR) & status implementasi |
| [STYLE.md](STYLE.md) | Ringkasan token & motion (sumber: root) |
| [AGENTS.md](AGENTS.md) | Aturan kerja agen |
| [HANDOFF_PROTOCOL.md](HANDOFF_PROTOCOL.md) | Format serah terima |
| [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | Skema di BOS (eksternal) |
| [API_CONTRACTS.md](API_CONTRACTS.md) | Endpoint BFF & kontrak BOS |
| [ENVIRONMENT_MATRIX.md](ENVIRONMENT_MATRIX.md) | Matriks env server/publik |
| [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md) | Anggaran performa & aset |
| [CICD.md](CICD.md) | Status & rekomendasi CI/CD |
| [TESTING.md](TESTING.md) | Test & status aktual |
| [DEBUG_PLAYBOOK.md](DEBUG_PLAYBOOK.md) | Diagnosis masalah umum |
| [ERROR_CODES.md](ERROR_CODES.md) | Daftar kode error |
| [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) | Checklist rilis |

## Integrasi ALPOSIA & Omnichannel
[ALPOSIA_BRIDGE_SYNC.md](ALPOSIA_BRIDGE_SYNC.md) · [CATALOG_AND_SKU_MAPPING.md](CATALOG_AND_SKU_MAPPING.md) · [STOCK_BUFFER_AND_RESERVATION.md](STOCK_BUFFER_AND_RESERVATION.md) · [ORDER_WEBHOOK_AND_STATUS.md](ORDER_WEBHOOK_AND_STATUS.md) · [STORE_PICKUP_AND_BITESHIP.md](STORE_PICKUP_AND_BITESHIP.md)

## Storefront, Checkout, Pembayaran & Loyalitas
[STOREFRONT_UX_AND_LOADING.md](STOREFRONT_UX_AND_LOADING.md) · [CHECKOUT_AND_MIDTRANS_NON_COD.md](CHECKOUT_AND_MIDTRANS_NON_COD.md) · [AFFILIATE_REFERRAL_WALLET.md](AFFILIATE_REFERRAL_WALLET.md) · [LOYALTY_POINTS_AND_TIERS.md](LOYALTY_POINTS_AND_TIERS.md) · [PROMO_DISCOUNT_AND_VOUCHER.md](PROMO_DISCOUNT_AND_VOUCHER.md) · [CUSTOMER_ACCOUNT_AND_HISTORY.md](CUSTOMER_ACCOUNT_AND_HISTORY.md)

## Admin Panel & Manajemen Konten (CMS)
[ADMIN_CMS_ROLES.md](ADMIN_CMS_ROLES.md) · [BANNER_AND_SLIDER_MANAGER.md](BANNER_AND_SLIDER_MANAGER.md) · [LAYOUT_AND_SECTION_BUILDER.md](LAYOUT_AND_SECTION_BUILDER.md) · [FLASH_SALE_AND_CAMPAIGN_ADMIN.md](FLASH_SALE_AND_CAMPAIGN_ADMIN.md) · [MEDIA_ASSET_OPTIMIZATION.md](MEDIA_ASSET_OPTIMIZATION.md)

## Keamanan Website, Admin & Integrasi ALPOSIA
[SECURITY.md](SECURITY.md) · [CUSTOMER_AUTH_AND_SESSION_SECURITY.md](CUSTOMER_AUTH_AND_SESSION_SECURITY.md) · [ADMIN_2FA_AND_RBAC_SECURITY.md](ADMIN_2FA_AND_RBAC_SECURITY.md) · [MIDTRANS_AND_BITESHIP_WEBHOOK_SECURITY.md](MIDTRANS_AND_BITESHIP_WEBHOOK_SECURITY.md) · [ALPOSIA_SYNC_SIGNATURE_SECURITY.md](ALPOSIA_SYNC_SIGNATURE_SECURITY.md) · [WALLET_AND_POINTS_ANTI_FRAUD.md](WALLET_AND_POINTS_ANTI_FRAUD.md) · [UPLOAD_AND_XSS_CSP_SECURITY.md](UPLOAD_AND_XSS_CSP_SECURITY.md) · [CHECKOUT_PRICE_TAMPER_GUARD.md](CHECKOUT_PRICE_TAMPER_GUARD.md) · [RATE_LIMIT_AND_BOT_PROTECTION.md](RATE_LIMIT_AND_BOT_PROTECTION.md)

## Log perubahan
Semua perubahan dicatat di [`../log/PERUBAHAN.md`](../log/PERUBAHAN.md).

## Deduplikasi
- `ANALISIS-WORKSPACE.md` dan `ATURAN-KERJA.md` (versi sebelumnya) telah dilebur ke dokumen-dokumen di atas dan dihapus agar tidak ada duplikasi.
- `CHANGELOG.md` hanya menunjuk ke `../log/PERUBAHAN.md` (tidak menggandakan entri).
- `STYLE.md` di folder ini sudah menjadi gabungan lengkap `DESIGN.md` + `STYLE.md` asli (root).
- Dokumen sumber yang dipindahkan/digabung: `AGENTS.md` → [AGENTS.md](AGENTS.md); `README.md` → file ini; `DESIGN.md` + `STYLE.md` → [STYLE.md](STYLE.md); `docs/TECHNICAL-PLAN.md` → lampiran di [ARCHITECTURE.md](ARCHITECTURE.md); `SECURITY-ISOLATION-RUNBOOK.md` → lampiran di [SECURITY.md](SECURITY.md); `OPERATIONS-SPEND-ALERTS.md` → [OPERATIONS-SPEND-ALERTS.md](OPERATIONS-SPEND-ALERTS.md).
- Di luar `aturan/` hanya tersisa `log/PERUBAHAN.md` (log perubahan) dan `.agents/skills/sea-ecommerce-ui/SKILL.md` (definisi skill yang dibaca harness — tidak dipindahkan agar skill tidak rusak).
