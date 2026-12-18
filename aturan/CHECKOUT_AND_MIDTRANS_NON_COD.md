# CHECKOUT & MIDTRANS (NON-COD) — website_netti

> Status: 🟡 Alur checkout + Midtrans Snap + simulator sandbox ada di repo; pencatatan pembayaran & webhook produksi ada di BOS. Tidak ada opsi COD/bayar di tempat pada skema saat ini.

## Alur checkout
1. Keranjang (`CartContext`, localStorage) → `/checkout`.
2. Isi data tamu: nama, WhatsApp (format Indonesia), alamat/kota/kode pos, metode kirim (REGULAR/INSTANT/PICKUP), voucher?, referral?.
3. Wajib centang Syarat & Ketentuan + Kebijakan Privasi (`legalConsent`, `policyVersion`).
4. Tombol hold-to-confirm (700ms) membuat pesanan.
5. `POST /api/storefront/orders` → validasi → BOS membuat order (status `PENDING_PAYMENT`) → respons berisi `totalAmount`, `snapToken`, `paymentUrl`.
6. Klien membuka `paymentUrl` Midtrans Snap (disanitasi dulu) — QRIS/VA/dll sesuai kanal Midtrans. Tidak ada COD dalam skema.
7. Pembayaran sukses → webhook Midtrans ke BOS → status `PAID`; BOS memotong stok. Gagal/kedaluwarsa → `EXPIRED`, reservasi dilepas.
8. Klien bisa melacak di `/lacak`.

## Keamanan checkout
- Schema Zod `.strict()` menolak field asing; **tidak** menerima harga/diskon/total/poin/komisi dari klien.
- Body maks 32 KB; rate limit `checkout` 10/60s; payload ber-allowlist saat diteruskan ke BOS.
- PICKUP ongkir 0; alamat wajib untuk kurir; validasi format WA/pos.
- Idempotensi: `requestId` 8–80 karakter + `X-Idempotency-Key`.
- Legal consent tercatat via `legal-acceptances`/order sesuai BOS.

## Midtrans di repo ini
- `MIDTRANS_SERVER_KEY` & `MIDTRANS_MODE` hanya server-side.
- `POST /api/storefront/payments/simulate`: **hanya** non-production + `MIDTRANS_MODE=sandbox`; mengirim event `PAID`/`EXPIRED` ke BOS dengan signature SHA-512 ala Midtrans. Di production → `SANDBOX_DISABLED` 403.
- Verifikasi signature: `verifyMidtransWebhookSignature` (SHA-512 `orderId+statusCode+grossAmount+serverKey`, timing-safe).
- Pembuatan transaksi Snap & penerimaan webhook nyata dilakukan BOS.

## Catatan & utang
- Judul "NON-COD" menegaskan tidak ada bayar di tempat; pastikan tidak ada penambahan opsi COD tanpa keputusan bisnis & perubahan skema.
- Belum ada test E2E otomatis; gunakan simulator untuk uji manual.
- Konfirmasi status pembayaran harus selalu dari BOS/webhook, bukan callback klien.
