# LOYALTY POINTS & TIERS — website_netti

> Status: 🟡 **Fondasi UI ada; data poin/tier menunggu endpoint BOS.** Tidak ada skema poin, tier, atau ledger di repo ini. Diperbarui 2026-12-19.

## Yang ada sekarang
- Halaman `/member` adalah halaman informasi **Netti Club (Member Bulanan)** sekaligus menampilkan panel *Status Poin & Tier Netti Club* dengan unavailable state jujur (`—` / "Menunggu endpoint BOS") — tanpa angka poin, tier, atau langganan fiktif.
- Harga diambil dari env `NEXT_PUBLIC_MEMBER_MONTHLY_PRICE_RP` (default **29000**).
- Pendaftaran/aktivasi diarahkan ke WhatsApp toko (`waSubscribeHref` dari `legal-config`), bukan checkout otomatis.
- `/daftar` hanya pendaftaran akun ringan + persetujuan legal; tidak ada login, profil, atau poin.
- `createOrderRequestSchema` tidak menerima field poin (sesuai guard anti-tamper).

## Kontrak yang dibutuhkan dari BOS
- BFF (direncanakan): `GET /api/storefront/member/loyalty`; BOS: `GET /api/storefront/members/me/loyalty` dengan `{ available, member: { tierCode, tierLabel, pointsBalance, subscriptionStatus, subscriptionExpiresAt?, history: [{ id, type, points, description, orderNo?, createdAt }] }, syncedAt }` atau `{ available: false, code: "BOS_ENDPOINT_NOT_AVAILABLE" }`; lihat `API_CONTRACTS.md` §6.1.
- Auth pelanggan/sesi akun diperlukan untuk membaca data milik sendiri; belum ada di repo.

## Bila akan dibangun
Rancangan minimum yang aman (di BOS, bukan di UI):
1. Ledger poin append-only per pelanggan + sumber transaksi (order, referral, koreksi manual), tanpa update saldo langsung.
2. Ekspansi poin hanya dari event pembayaran terverifikasi (`PAID`/`COMPLETED`), idempoten per order.
3. Tier dihitung dari akumulasi belanja/poin dengan aturan yang terdokumentasi; jangan hitung di klien.
4. Rate limit + audit log; tolak input poin/komisi dari klien (schema strict sudah mendukung).
5. Tampilkan riwayat poin di halaman akun yang terautentikasi (saat ini belum ada auth pelanggan).

## Rujukan
`src/app/member/page.tsx`, `ARCHITECTURE.md`, `CHECKOUT_PRICE_TAMPER_GUARD.md`, `WALLET_AND_POINTS_ANTI_FRAUD.md`.
