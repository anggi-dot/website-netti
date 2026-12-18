# ERROR CODES — website_netti

> Diperbarui: 2026-12-16. Dikumpulkan dari kode `src/lib` dan route API.

## 1. `BosConnectorError` (`src/lib/bos-client.ts`)
| Code | HTTP default | Arti |
|---|---|---|
| `NOT_CONFIGURED` | 503 | Env BOS belum lengkap / masih placeholder |
| `UNREACHABLE` | 503 | fetch gagal/timeout ke BOS |
| `HTTP_ERROR` | status BOS (default 503) | BOS mengembalikan non-2xx |
| `INVALID_RESPONSE` | 503 | Respons BOS tidak valid |

## 2. Kode error API route
| Code | Arti / asal |
|---|---|
| `RATE_LIMITED` | Melewati bucket rate limit (429 + `Retry-After`) |
| `VALIDATION_ERROR` | Schema Zod gagal (400) |
| `PAYLOAD_TOO_LARGE`, `INVALID_JSON`, `PROTOTYPE_POLLUTION_DETECTED` | `parseSafeJsonBody` (400/413; cek `security.ts`) |
| `UNAUTHORIZED` | Admin tidak terautentikasi (401) |
| `INTERNAL_ERROR` | Kegagalan server (500) |
| `SANDBOX_DISABLED` | Simulator bayar dipanggil di production/non-sandbox (403) |
| `NOT_CONFIGURED` | Dipakai juga di simulator bila `NETTI_BOS_API_URL` kosong (503) |
| `INVALID_PARAMS` | Body simulator tidak valid (400) |
| `INVALID_VOUCHER_FORMAT` | Format kode voucher salah (400) |
| `VOUCHER_NOT_FOUND` | Voucher tidak ada di katalog BOS (200, `valid:false`) |
| `MIN_SPEND_NOT_MET` | Subtotal < `minSpendRp` (200, `valid:false` + sisa) |
| `INVALID_ALIAS` | Alias referral tidak valid (400) |
| `INVALID_REDIRECT_TARGET` | `next`/`returnTo` admin bukan path internal (400) |
| `FILE_REQUIRED` | Upload tanpa file (400) |
| `INVALID_IMAGE_CONTENT` | Isi file bukan JPG/PNG/WebP valid (400) |
| `UPLOAD_ERROR` | Kegagalan Sharp/IO saat upload (500, dicatat) |

## 3. Error tracker (`src/lib/error-tracker.ts`)
- `StructuredErrorEntry`: `{ errorId, timestamp, level, service: "netti.id", area, code, message, meta }`.
- `code` default `INTERNAL_ERROR`; area & message dari pemanggil.
- Key sensitif diredaksi menjadi `[REDACTED]` (secret, token, cookie, signature, whatsapp, email, address, card, cvv, dll.); kedalaman >4 → `[TRUNCATED]`.

## 4. Pemetaan ke UI
- Tampilkan pesan ramah berbahasa Indonesia dari field `message`; jangan bocorkan detail internal/stack.
- Lihat `src/lib/format.ts` untuk label status order.
