# LOYALTY POINTS & TIERS — website_netti

> Status: ⛔ **Belum diimplementasikan di repo ini.** Tidak ada skema poin, tier, atau ledger. Diperbarui 2026-12-16.

## Yang ada sekarang
- Halaman `/member` adalah **halaman informasi** langganan **Netti Club (Member Bulanan)**: menyebut harga khusus member, promo eksklusif, dan poin belanja di toko fisik & online.
- Harga diambil dari env `NEXT_PUBLIC_MEMBER_MONTHLY_PRICE_RP` (default **29000**).
- Pendaftaran/aktivasi diarahkan ke WhatsApp toko (`waSubscribeHref` dari `legal-config`), bukan checkout otomatis.
- `/daftar` hanya pendaftaran akun ringan + persetujuan legal; tidak ada login, profil, atau poin.
- `createOrderRequestSchema` tidak menerima field poin (sesuai guard anti-tamper).

## Bila akan dibangun
Rancangan minimum yang aman (di BOS, bukan di UI):
1. Ledger poin append-only per pelanggan + sumber transaksi (order, referral, koreksi manual), tanpa update saldo langsung.
2. Ekspansi poin hanya dari event pembayaran terverifikasi (`PAID`/`COMPLETED`), idempoten per order.
3. Tier dihitung dari akumulasi belanja/poin dengan aturan yang terdokumentasi; jangan hitung di klien.
4. Rate limit + audit log; tolak input poin/komisi dari klien (schema strict sudah mendukung).
5. Tampilkan riwayat poin di halaman akun yang terautentikasi (saat ini belum ada auth pelanggan).

## Rujukan
`src/app/member/page.tsx`, `ARCHITECTURE.md`, `CHECKOUT_PRICE_TAMPER_GUARD.md`, `WALLET_AND_POINTS_ANTI_FRAUD.md`.
