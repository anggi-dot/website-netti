# AFFILIATE REFERRAL & WALLET — website_netti

> Status: 🟡 Tracking referral + panel generator tautan ada di repo; **ringkasan klik/konversi, saldo komisi, dan pencairan menunggu endpoint BOS**. Diperbarui 2026-12-19.

## Yang sudah ada
- Tipe `StorefrontReferralProgram` & data referral dari katalog BOS; banner slot `BOTTOM_COMMUNITY` untuk ajakan mitra; `ReferralBanner`/`ReferralCapture`.
- Query `?ref=alias` ditangkap `ReferralCapture` dengan `sanitizeReferralQueryParam` (`src/lib/referral-links.ts`): NFKC, lowercase, hanya `[a-z0-9_-]`, 3–32 karakter; alias tidak valid diabaikan.
- `POST /api/storefront/referral/track`:
  - rate limit `referral_track` 25/60s, body maks 4 KB, validasi schema;
  - set cookie **`netti_ref_verified`** (`httpOnly`, `sameSite=lax`, `secure` di production, `path=/`, maxAge 14 hari);
  - respons `{ ok, alias, attributionModel: "LAST_CLICK", cookieDays: 14 }`.
- Checkout meneruskan `referralAlias` ke BOS; atribusi/komisi final di BOS.
- Panel `/mitra-referral` (`ReferralPartnerPanel`) membuat/menyalin `https://netti.id/?ref=<alias>` (tombol ≥44px, clipboard + toast `sonner`); ringkasan klik/konversi/komisi menampilkan *unavailable state* jujur sampai endpoint BOS tersedia.

## Yang menunggu endpoint BOS
- `GET /api/storefront/referral/summary` (BFF) → `GET /api/storefront/referral/me/summary` di BOS: `{ available, referral: { alias, clicks, conversions, commissionBalanceRp, commissionPendingRp, payoutStatus, attributionModel, cookieDays }, syncedAt }`; lihat `API_CONTRACTS.md` §6.2.
- Wallet/dompet, riwayat komisi detail, pencairan/payout, syarat & pajak, deteksi fraud, dashboard mitra penuh.
- Skema database untuk referral/komisi (milik BOS).

## Aturan & rekomendasi
- Jangan menambah kredit saldo atau angka klik/konversi/komisi di klien; semua nilai moneter harus server-authoritative di BOS.
- Last-click 14 hari adalah keputusan yang terdokumentasi di route; perubahannya harus disertai alasan & log.
- Anti-fraud yang disarankan (lihat `WALLET_AND_POINTS_ANTI_FRAUD.md`): ledger idempoten, batas per akun, verifikasi kepemilikan order, pencairan manual/berjenjang.
- Jangan mencatat alias/identitas mitra ke log mentah.
