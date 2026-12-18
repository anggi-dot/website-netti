# AFFILIATE REFERRAL & WALLET — website_netti

> Status: 🟡 Tracking referral ada di repo; **wallet, komisi, dan pencairan tidak ada di repo** (kemungkinan dikelola BOS). Diperbarui 2026-12-16.

## Yang sudah ada
- Tipe `StorefrontReferralProgram` & data referral dari katalog BOS; banner slot `BOTTOM_COMMUNITY` untuk ajakan mitra; `ReferralBanner`/`ReferralCapture`.
- Query `?ref=alias` ditangkap `ReferralCapture`; alias dinormalisasi (`normalizeReferralAlias`, regex `^[a-z0-9_-]{3,32}$`).
- `POST /api/storefront/referral/track`:
  - rate limit `referral_track` 25/60s, body maks 4 KB, validasi schema;
  - set cookie **`netti_ref_verified`** (`httpOnly`, `sameSite=lax`, `secure` di production, `path=/`, maxAge 14 hari);
  - respons `{ ok, alias, attributionModel: "LAST_CLICK", cookieDays: 14 }`.
- Checkout meneruskan `referralAlias` ke BOS; atribusi/komisi final di BOS.

## Yang tidak ada di repo ini
- Wallet/dompet, saldo, riwayat komisi, pencairan/payout, syarat & pajak, deteksi fraud, dashboard mitra.
- Skema database untuk referral/komisi (milik BOS).

## Aturan & rekomendasi
- Jangan menambah kredit saldo di klien; semua nilai moneter harus server-authoritative di BOS.
- Last-click 14 hari adalah keputusan yang terdokumentasi di route; perubahannya harus disertai alasan & log.
- Anti-fraud yang disarankan (lihat `WALLET_AND_POINTS_ANTI_FRAUD.md`): ledger idempoten, batas per akun, verifikasi kepemilikan order, pencairan manual/berjenjang.
- Jangan mencatat alias/identitas mitra ke log mentah.
