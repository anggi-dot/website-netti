# CUSTOMER AUTH & SESSION SECURITY — website_netti

> Status: ⛔ **Belum ada autentikasi/sesi pelanggan di repo ini.** Diperbarui: 2026-12-16.

## Fakta saat ini
- `/daftar` hanya mengirim nama, WhatsApp, persetujuan legal ke `POST /api/storefront/legal-acceptances`; tidak membuat akun/login/sesi.
- Tidak ada cookie sesi pelanggan, tidak ada kata sandi/OTP/refresh token, tidak ada route login/logout/riwayat akun.
- `/lacak` adalah pelacakan tamu berdasarkan nomor order + verifikasi 4 digit terakhir WA.
- Cookie yang ada: `netti_admin_session` (admin), `netti_ref_verified` (referral, HttpOnly 14 hari), preferensi consent (`netti_consent_v1`).
- Wishlist & keranjang hanya di localStorage.

## Bila autentikasi pelanggan dibangun
1. **Utamakan BOS sebagai identity provider** — website cukup menyimpan sesi ringan.
2. Cookie sesi: `HttpOnly; Secure; SameSite=Lax` (atau Strict untuk sensitif), rotasi token setelah login, TTL pendek + refresh, logout server-side mencabut token.
3. OTP WhatsApp: rate limit per nomor & per IP, batas percobaan, kedaluwarsa pendek, token sekali pakai.
4. Jangan menaruh PII/token di localStorage atau query string; jangan log nomor WA penuh.
5. Otorisasi riwayat pesanan berdasarkan identitas sesi (bukan hanya nomor order).
6. Lindungi endpoint baru dengan rate limit bucket yang sesuai dan validasi Zod.
7. Tambah test keamanan untuk replay, session fixation, CSRF, dan token tamper.

## Rujukan
`SECURITY.md`, `ADMIN_2FA_AND_RBAC_SECURITY.md`, `CUSTOMER_ACCOUNT_AND_HISTORY.md`, `src/lib/auth-security.ts` (pola HMAC yang bisa dijadikan acuan).
