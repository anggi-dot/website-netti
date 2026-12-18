# ADMIN CMS & ROLES — website_netti

> Status: 🟡 Autentikasi admin tunggal sudah ada; **RBAC multi-peran belum ada**.

## Implementasi saat ini
- Login: `/admin/login` + `POST /api/admin/auth/session` (body `{ secret, next?, returnTo? }`), rate limit `admin_auth` 8/60s.
- Secret: env `WEBSITE_ADMIN_API_SECRET`; login menggunakan `timingSafeStringEqual`.
- Sesi: cookie **`netti_admin_session`** = payload base64url `{ role: "ADMIN", exp }` + HMAC-SHA256; TTL **8 jam**; `HttpOnly`, `SameSite=Lax`, `Secure` di production; `path=/`.
- Otorisasi: `verifyAdminRequest()` menerima cookie sesi **atau** header `x-admin-secret` / `Authorization: Bearer <secret>` (untuk otomasi).
- Fail-closed: tanpa `WEBSITE_ADMIN_API_SECRET`, akses admin ditolak di semua environment (termasuk development); login admin mengembalikan 503 `AUTH_NOT_CONFIGURED`.
- Redirect login divalidasi anti open-redirect (`resolveSafeRedirectTarget`).
- Indikator sinkronisasi: `BannerCmsClient` menampilkan status query BOS (tersinkron/menyinkronkan/gagal) dan `WebsiteStudioClient` menampilkan status config lokal terisolasi (tidak memakai koneksi BOS); keduanya tetap tunduk pada auth fail-closed.
## Halaman & API admin
- `/admin/login`, `/admin/website/studio`, `/admin/website/banners`.
- API: `/api/admin/auth/session`, `/api/admin/website/studio` (GET/PUT), `/api/admin/website/banners` (GET/POST), `/api/admin/website/banners/[id]` (GET/PATCH/DELETE), `/api/admin/website/banners/upload` (POST).
- Semua route admin memanggil `verifyAdminRequest`; tulis & upload kena rate limit `admin_write` 30/60s.

## Yang belum ada
- Peran/izin terpisah (mis. admin, editor, uploader), manajemen pengguna, audit log aksi admin, 2FA.
- Penghapusan sesi server-side (logout hanya menghapus cookie; token tetap valid sampai `exp`).

## Rekomendasi
Lihat `ADMIN_2FA_AND_RBAC_SECURITY.md`. Untuk sementara: satu secret kuat (≥32 karakter acak) per lingkungan, rotasi berkala, jangan gunakan header secret dari browser publik, batasi akses jaringan admin.
