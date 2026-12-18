# ADMIN 2FA & RBAC SECURITY — website_netti

> Status: ⛔ **2FA dan RBAC multi-peran belum diimplementasikan.** Yang ada: satu secret admin + cookie sesi HMAC. Diperbarui: 2026-12-16.

## Implementasi saat ini
- Secret bersama `WEBSITE_ADMIN_API_SECRET`; login via `POST /api/admin/auth/session`.
- Cookie `netti_admin_session`: base64url payload `{ role: "ADMIN", exp }` + HMAC-SHA256; HttpOnly, SameSite=Lax, Secure di production; TTL 8 jam.
- `verifyAdminRequest` menerima cookie atau header `x-admin-secret` / `Authorization: Bearer <secret>`.
- Fail-closed di production / `REQUIRE_ADMIN_AUTH=true` bila secret tidak diset; fail-open di dev tanpa secret.
- Rate limit login `admin_auth` 8/60s; redirect login anti open-redirect.
- Semua admin memakai role tunggal `ADMIN`; tidak ada pemisahan izin.

## Risiko
- Secret bersama tidak dapat diaudit per orang; rotasi memutus semua sesi.
- Tidak ada 2FA; kebocoran secret = akses penuh CMS.
- Tidak ada pembatalan sesi server-side.
- Header secret untuk otomasi berisiko bila dipakai dari browser.

## Rekomendasi (bertahap)
1. **RBAC**: peran `ADMIN`, `EDITOR` (banner/studio), `UPLOADER`; cek izin per route/aksi; simpan peran di tiket sesi bertanda tangan.
2. **2FA**: TOTP (atau OTP via kanal tepercaya) untuk login admin; rate limit & lockout; kode pemulihan.
3. **Audit log**: siapa, kapan, aksi, entitas, hasil — tanpa data rahasia.
4. **Sesi**: token acak server-side dengan revocation, idle timeout, rotasi setelah login/privilege change.
5. Uji regresi keamanan dan catat perubahan di log.

## Rujukan
`ADMIN_CMS_ROLES.md`, `src/lib/auth-security.ts`, `src/app/api/admin/auth/session/route.ts`.
