# ORDER, WEBHOOK & STATUS — website_netti

> Status: 🟡 Order & pelacakan terpasang via BOS; webhook Midtrans nyata & perubahan status diproses BOS. Di repo ini hanya simulator sandbox.

## Pembuatan order
- `POST /api/storefront/orders` → validasi rate limit `checkout` + body (32 KB) + `createOrderRequestSchema` → panggil `createStorefrontOrder` (HMAC + idempotency).
- Payload allow-list eksplisit; field klien di luar skema dibuang/ditolak (`.strict()`).
- Pickup: alamat diganti `buildPickupOrderAddress()` → "Ambil di Toko (Store Pickup) — Playforia Lantai 2 (Baby Shop by Netti)" (+ alamat env bila terkonfigurasi) dan ongkir dipaksa 0.

## Status pesanan (`OrderStatus`)
`PENDING_PAYMENT`, `PAID`, `PACKING`, `READY_FOR_PICKUP`, `SHIPPED`, `COMPLETED`, `CANCELLED`, `EXPIRED`.
Label & tampilan stepper di `src/lib/format.ts` dan `src/app/lacak/page.tsx`.

## Pelacakan
- `GET /api/storefront/orders/[orderNo]` → rate limit `order_track` (15/60s); BOS mengembalikan `OrderTrackingResponse` (status, item, total, ongkir, dll.).
- Teknis: nomor order + verifikasi 4 digit terakhir WhatsApp sesuai TECHNICAL-PLAN; jangan tampilkan PII berlebih.

## Pembayaran & webhook
- `createStorefrontOrder` mengembalikan `CreateOrderResponse` (termasuk `totalAmount`, `snapToken`, `paymentUrl`).
- Klien diarahkan ke Midtrans Snap (paymentUrl yang disanitasi `sanitizePaymentRedirectUrl`).
- Webhook Midtrans nyata masuk ke **BOS** (bukan route website ini); helper verifikasi signature SHA-512 tersedia di `src/lib/security.ts`.
- Simulator dev: `POST /api/storefront/payments/simulate` — hanya aktif bila `NODE_ENV != production` dan `MIDTRANS_MODE=sandbox`; mensimulasikan aksi `PAID`/`EXPIRED` ke BOS dengan payload & signature ala webhook Midtrans.

## Aturan
- Jangan membuat route webhook publik baru tanpa verifikasi signature + idempotensi.
- Status order tidak boleh diubah dari klien.
- Uji E2E: buat order → simulate PAID (stok terpotong) & EXPIRED (stok dilepas) → cek `/lacak`.
