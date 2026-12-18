# CUSTOMER ACCOUNT & HISTORY — website_netti

> Status: ⛔ **Belum ada autentikasi/akun pelanggan di repo ini.** Yang ada hanya pendaftaran ringan, halaman informasi member, wishlist lokal, dan lacak pesanan tamu.

## Yang ada
| Fitur | Implementasi | Catatan |
|---|---|---|
| Pendaftaran | `/daftar` (client) → `POST /api/storefront/legal-acceptances` | Nama + WhatsApp + consent; kontak di-hash (SHA-256 16 hex) untuk audit; data dikirim ke BOS |
| Lacak pesanan | `/lacak` → `GET /api/storefront/orders/[orderNo]` | Tamu: nomor order + verifikasi 4 digit terakhir WA (sesuai TECHNICAL-PLAN) |
| Wishlist | `WishlistContext` + `/wishlist` | Disimpan di perangkat (localStorage); tidak tersinkron ke akun |
| Keranjang | `CartContext` | localStorage; tidak tersinkron |
| Member | `/member` | Halaman informasi langganan bulanan; aktivasi via WhatsApp |
| Consent | `ConsentBanner`, `consent-gate.ts` | Preferensi essential/analytics/marketing per perangkat |

## Yang tidak ada
- Login/registrasi dengan password/OTP, sesi pelanggan (cookie/JWT), reset kata sandi, verifikasi email/WA.
- Profil pelanggan, riwayat pesanan per akun, alamat tersimpan, poin/tier, voucher milik akun.
- Sinkronisasi keranjang/wishlist lintas perangkat.
- Route pelanggan selain lacak berbasis nomor order.

## Rekomendasi bila dibangun
1. Auth pelanggan ditangani BOS atau IdP; website hanya menyimpan sesi HttpOnly/Secure/SameSite=Lax dengan rotasi token.
2. Jangan menaruh PII sensitif di localStorage; wishlist/keranjang lokal tetap anonim.
3. Riwayat pesanan harus diotorisasi per pemilik (bukan hanya nomor order).
4. Selaraskan dengan `CUSTOMER_AUTH_AND_SESSION_SECURITY.md` dan `SECURITY.md`.
