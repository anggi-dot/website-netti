# WALLET & POINTS ANTI-FRAUD — website_netti

> Status: ⛔ **Wallet, poin, komisi, dan ledger belum ada di repo ini.** Dokumen ini berisi guardrail bila fitur dibangun (kemungkinan besar di BOS). Diperbarui: 2026-12-16.

## Kondisi saat ini
- Tidak ada field/endpoint saldo, poin, wallet, atau payout di website.
- `createOrderRequestSchema` tidak menerima nominal/poin/komisi dari klien (strict).
- Referral hanya tracking alias (cookie HttpOnly 14 hari) + `referralAlias` dikirim ke BOS.
- Halaman `/member` hanya informasi langganan; tidak ada transaksi poin.

## Guardrail wajib bila dibangun
1. **Server-authoritative**: semua saldo/poin disimpan & dihitung di BOS; website hanya menampilkan.
2. **Ledger append-only** dengan idempotency key per event (order id, refund id, payout id); saldo = hasil agregasi, bukan field yang di-update bebas.
3. **Ekspansi hanya dari event terverifikasi** (pembayaran `PAID`, referral valid setelah order selesai, dsb.); refund/expiry membalikkan sesuai aturan.
4. **Anti self-referral** & deteksi duplikat akun (nomor WA/email/perangkat), batas per akun/hari, review manual untuk payout.
5. **Tidak percaya klien**: jangan pernah mengirim poin/komisi dari form; schema strict tetap dipertahankan.
6. **Rate limit + audit log** untuk klaim, redeem, dan payout; tidak mencatat PII mentah.
7. **Payout manual/berjenjang** dengan persetujuan admin; jangan otomatis tanpa kontrol.

## Rujukan
`AFFILIATE_REFERRAL_WALLET.md`, `LOYALTY_POINTS_AND_TIERS.md`, `CHECKOUT_PRICE_TAMPER_GUARD.md`, `SECURITY.md`.
