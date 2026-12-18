# ALPOSIA SYNC SIGNATURE SECURITY — website_netti

> Status: ✅ Signing request keluar terpasang di `src/lib/bos-client.ts` & verifikasi helper di `src/lib/security.ts`. Verifikasi sisi BOS ada di `netti-bos`.

## Skema tanda tangan
- Header: `X-Storefront-Key` (API key), `X-Storefront-Timestamp` (Unix detik), `X-Storefront-Signature`.
- Payload ditandatangani: `<timestamp>.<rawBody>` dengan HMAC-SHA256 memakai `NETTI_BOS_HMAC_SECRET` (hex lowercase).
- Hanya **POST/PATCH** yang ditandatangani dan membawa `Content-Type: application/json`; GET mengandalkan key + HTTPS.
- `X-Idempotency-Key` untuk operasi order.

## Verifikasi (helper)
`verifyHmacRequestSignature({ secret, timestamp, rawBody, receivedSignature, maxDriftSeconds=300 })`:
1. timestamp numerik & selisih ≤300 detik (anti replay window);
2. hitung HMAC yang diharapkan;
3. bandingkan timing-safe (`timingSafeStringEqual`).
- `rawBody` harus persis byte yang ditandatangani (jangan re-serialize setelah signing).
- Placeholder `change-me-*` ditolak fail-closed (`NOT_CONFIGURED`).

## Prinsip keamanan
- Secret HMAC hanya di server; jangan pernah `NEXT_PUBLIC_`.
- Jika body kosong/non-JSON, perilaku harus konsisten antara pengirim & penerima.
- BOS wajib menolak timestamp di luar jendela, signature salah, key salah, dan replay idempotency key yang tidak sesuai.
- Rotasi secret: dukung dua secret selama transisi (di BOS) bila memungkinkan; catat prosedur.
- Pastikan HTTPS end-to-end di produksi.

## Aturan perubahan
Perubahan format signature = perubahan protokol lintas repo → perbarui `API_CONTRACTS.md`, uji dengan BOS, dan catat di `../log/PERUBAHAN.md`.
