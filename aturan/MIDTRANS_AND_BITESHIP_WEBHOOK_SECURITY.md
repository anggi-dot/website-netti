# MIDTRANS & BITESHIP WEBHOOK SECURITY — website_netti

> Status: 🟡 Helper verifikasi & simulator sandbox ada di repo; **webhook nyata (Midtrans/Biteship) masuk ke Netti BOS**, bukan route di repo ini. Diperbarui 2026-12-16.

## Midtrans
- Verifikasi signature: `verifyMidtransWebhookSignature({ orderId, statusCode, grossAmount, serverKey, receivedSignature })` — SHA-512 dari `orderId + statusCode + grossAmount + serverKey`, dibandingkan timing-safe (hash SHA-256 + `timingSafeEqual`). Signature tidak valid ditolak.
- Simulator `POST /api/storefront/payments/simulate`:
  - 403 `SANDBOX_DISABLED` bila `NODE_ENV=production` atau `MIDTRANS_MODE != sandbox`;
  - rate limit `payment_simulate` 10/60s; body maks 8 KB; schema ketat (`orderNo`, `totalAmount`, `action: PAID|EXPIRED`);
  - membuat payload & signature ala Midtrans lalu mengirim ke BOS (hanya uji lokal).
- `MIDTRANS_SERVER_KEY` hanya server-side; `MIDTRANS_MODE=production` di produksi.

## Biteship
- Website hanya memanggil BOS via `POST /api/storefront/shipping/quote` (rate limit 30/60s). Tidak ada kunci/endpoint Biteship langsung di repo ini; tidak ada route webhook Biteship.
- Timeout fetch ongkir 8 detik menurut `OPERATIONS-SPEND-ALERTS.md`.

## Aturan untuk webhook (di BOS atau route baru)
1. Wajib verifikasi signature asli (Midtrans SHA-512) / mekanisme resmi Biteship **sebelum** memproses.
2. Idempoten: event yang sama tidak boleh memotong stok/mengubah status dua kali (gunakan `orderId`/`transaction_id` sebagai kunci).
3. Hanya ini sumber perubahan status `PAID`/`EXPIRED`/pengiriman; jangan percaya callback klien.
4. Validasi ulang nominal terhadap order (grossAmount) dan rekonsiliasi status.
5. Jangan log signature/server key; sensor payload PII.
6. Rate limit/allowlist bila memungkinkan; respons cepat dan tahan replay.

## Rujukan
`src/lib/security.ts`, `src/app/api/storefront/payments/simulate/route.ts`, `SECURITY.md`, `OPERATIONS-SPEND-ALERTS.md`.
