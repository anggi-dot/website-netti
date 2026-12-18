# ARCHITECTURE — website_netti

> Status: ✅ Arsitektur sudah terpasang di repo.
> Diperbarui: 2026-12-16

## Identitas
Storefront D2C **Baby Shop by Netti** (`netti.id`, tagline "Caring for Every Step"). Repo terpisah dari ERP/POS **Netti BOS / ALPOSIA** (`netti-bos`). Tidak ada akses langsung ke database PostgreSQL POS.

## Stack aktual
- Next.js **16.5.1** App Router, React **19.2.0**, TypeScript strict.
- Node `>=24 <25`, port dev **3001** (BOS di 3000).
- Tanpa Tailwind: CSS global + design tokens di `src/app/globals.css`.
- Font `@fontsource/plus-jakarta-sans`, ikon `@phosphor-icons/react` via `StoreIcons.tsx`.
- `motion` + `sonner` + `canvas-confetti` (dynamic import), `@tanstack/react-query`, `react-hook-form` + `zod`.
- `@upstash/ratelimit` + `@upstash/redis`, `sharp`, `vitest`, ESLint 9.

## Alur data
```text
Browser
  │ fetch /api/storefront/* atau Server Component
  ▼
Next.js (website_netti) ── src/lib/bos-client.ts (server-only)
  │ X-Storefront-Key + HMAC-SHA256 (POST/PATCH) + X-Idempotency-Key
  ▼
Netti BOS / ALPOSIA (/api/storefront/*)
```

## Batas modul
| Lapisan | Lokasi | Tanggung jawab |
|---|---|---|
| Halaman publik | `src/app/` (katalog, produk, keranjang, checkout, lacak, legal, dll.) | UI & fetching |
| Admin CMS | `src/app/admin/*`, `src/app/api/admin/*` | Login admin, Banner CMS, Website Studio |
| BFF storefront | `src/app/api/storefront/*` | Proxy tervalidasi ke BOS, rate limit, mapping error |
| Klien BOS | `src/lib/bos-client.ts` | HTTP + HMAC, timeout, DTO mapping zero-HPP |
| Validasi/keamanan | `security.ts`, `auth-security.ts`, `rate-limit.ts`, `consent-gate.ts`, `url-safe.ts`, skema `*-schema.ts` | Validasi, auth, proteksi |
| Data config lokal | `data/website-studio-config.json` (runtime) | Layout & popup CMS, tulis atomik |
| Media | `public/banners/uploads/` | Hasil upload Sharp (WebP/PNG) |

## Prinsip arsitektur (terkunci)
1. **Server-side secret isolation** — rahasia hanya di server; tidak pernah `NEXT_PUBLIC_`.
2. **Zero HPP leak** — DTO mapper eksplisit; `hpp`, `costRecord`, `margin`, `supplier` tidak diteruskan.
3. **Fail-closed** — BOS error/kosong → 503, tanpa data/transaksi palsu.
4. **Idempotensi order** — `requestId` UUID + `X-Idempotency-Key`.
5. **Zero data fiktif** — tanpa rating/ulasan/terjual/diskon palsu.
6. **Admin terisolasi** — CMS & login admin di repo ini, BOS hanya tautan keluar.
7. **Validasi ketat** — Zod, anti prototype pollution, batas ukuran body, URL ber-allowlist.

## Yang BUKAN tanggung jawab repo ini
Harga/discount/total authoritative, stok, pembayaran Midtrans, ongkir Biteship, database POS, dan webhook nyata ada di **Netti BOS**. Repo ini memanggil/meneruskan dan memvalidasi.

## Rujukan
`ARCHITECTURE.md` (dokumen ini + lampiran rencana teknis), `SECURITY.md`, `src/lib/bos-client.ts`, `src/app/api/**`, `next.config.ts`.


---

## Lampiran: Rencana Teknis Asli (v1.0, 25 Nov 2026)

> Dipindahkan dari `docs/TECHNICAL-PLAN.md` ke lampiran ini pada 2026-12-16. Dipertahankan sebagai arsip sejarah; beberapa detail sudah drift dari kode aktual (mis. Next.js 16.4.3 → aktual 16.5.1, struktur direktori belum mencakup halaman/admin baru). Untuk kondisi aktual, utamakan bagian utama dokumen ini, `API_CONTRACTS.md`, dan `STATE_AND_DECISIONS.md`.

**Versi:** 1.0 (MVP Fase 1)  
**Tanggal:** 25 November 2026  
**Acuan:**
- PRD v1.1 — Website Toko (Storefront) Baby Shop by Netti Terintegrasi POS
- `NETTI-BRAND-VISUAL-SYSTEM.md` (Locked)
- `LILLA-UX-REFERENCE.md`
- `COMMERCE-CONNECTOR.md`

---

### 1. Arsitektur Aplikasi & Pemisahan Domain

Storefront berada di repository terpisah (`e:\website_netti`) dan **tidak pernah mengakses database PostgreSQL POS secara langsung**. Seluruh komunikasi data dilakukan dari sisi server (Next.js Route Handlers / Server Components) ke **Website Connector REST API** di Netti BOS.

```mermaid
flowchart LR
    Browser["Browser Pelanggan (Mobile / Desktop)"] --> NextApp["Next.js App Router\n(website_netti)"]
    NextApp -->|"Server-only BFF (/api/storefront/*)"| Connector["Website Connector Client\n(X-Storefront-Key + HMAC-SHA256)"]
    Connector -->|"HTTPS REST API"| BOS["Netti BOS / ALPOSIA POS\n(/api/storefront/*)"]
```

### Prinsip Keamanan & Integritas
1. **Server-Side Secret Isolation:** `NETTI_BOS_API_KEY` dan `NETTI_BOS_HMAC_SECRET` hanya dibaca di server (tidak pernah berawalan `NEXT_PUBLIC_`).
2. **Zero HPP Leak Guard:** DTO mapper di sisi storefront secara eksplisit hanya memetakan field publik (`code`, `name`, `brand`, `category`, `images`, `variants`, `weightGrams`, `price`, `stockStatus`, `availableQty`). Field internal (`hpp`, `costRecord`, `margin`, `supplier`) tidak pernah diteruskan ke UI.
3. **Fail-Closed Checkout:** Jika BOS API tidak terjangkau atau mengembalikan error, proses checkout ditolak secara aman tanpa menyimpan transaksi lokal palsu.
4. **Idempotensi Checkout:** Setiap submit order menghasilkan `requestId` (UUID v4) yang dikirim ke `POST /api/storefront/orders` agar retry jaringan atau klik ganda tidak membuat pesanan ganda.
5. **Integritas Data UI:** Dilarang menampilkan ulasan palsu, rating fiktif, promo fiktif, atau angka stok buatan. Jika katalog BOS belum terhubung, UI menampilkan status jujur ("Katalog POS belum terhubung").

---

### 2. Tech Stack (Selaras Ekosistem Netti BOS)

- **Framework:** Next.js `16.4.3` (App Router, TypeScript strict)
- **UI Library:** React `19.2.0`
- **Styling:** CSS Modules / Global Design Tokens (`brand-tokens.css` resmi Netti) — tanpa dependency CSS berat agar LCP mobile < 2,5 detik
- **Tipografi:** `@fontsource/plus-jakarta-sans` (self-hosted, zero layout shift)
- **Ikon:** `@phosphor-icons/react`
- **Aset Logo:** Salinan resmi dari `netti-bos/public/brand/` (`netti-logo-horizontal.png`, `netti-logo-stacked.png`, `netti-mark.png`)

---

### 3. Struktur Direktori

```text
website_netti/
├── docs/
│   └── TECHNICAL-PLAN.md
├── public/
│   └── brand/
│       ├── netti-logo-horizontal.png
│       ├── netti-logo-stacked.png
│       └── netti-mark.png
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout, Plus Jakarta Sans, CartProvider, Header & Mobile Bottom Nav
│   │   ├── globals.css                   # Netti locked design tokens & base utility classes
│   │   ├── page.tsx                      # Beranda (Search dominan, Banner, Kategori, Brand, Katalog)
│   │   ├── katalog/
│   │   │   └── page.tsx                  # Daftar produk + filter (Kategori, Brand, Harga, Hanya Tersedia)
│   │   ├── produk/
│   │   │   └── [code]/
│   │   │       └── page.tsx              # Detail produk (Galeri multi-foto, Varian, Stok real-time, Berat, CTA)
│   │   ├── keranjang/
│   │   │   └── page.tsx                  # Keranjang belanja + input kode voucher WEBSITE
│   │   ├── checkout/
│   │   │   └── page.tsx                  # Guest Checkout (Nama, WA, Alamat, Reguler/Instan/Pickup, Idempotent Order)
│   │   ├── lacak/
│   │   │   └── page.tsx                  # Lacak pesanan (No. Order + 4 digit terakhir WA)
│   │   └── api/
│   │       └── storefront/
│   │           ├── catalog/route.ts      # Proxy read-only ke BOS GET /api/storefront/catalog
│   │           ├── products/[code]/route.ts
│   │           ├── shipping/quote/route.ts
│   │           ├── orders/route.ts       # Proxy write HMAC-signed ke BOS POST /api/storefront/orders
│   │           └── orders/[orderNo]/route.ts
│   ├── components/
│   │   ├── StoreHeader.tsx               # Header desktop/mobile dengan logo resmi & search bar dominan
│   │   ├── MobileBottomNav.tsx           # Bottom nav mobile-first (Beranda, Katalog, Keranjang, Lacak)
│   │   ├── ProductCard.tsx               # Kartu produk fokus foto, harga WEBSITE, badge stok terverifikasi
│   │   ├── ProductDetailClient.tsx       # Galeri multi-foto, pilih varian, qty, tombol + Keranjang / Beli Sekarang
│   │   ├── CartContext.tsx               # State keranjang (localStorage) + sinkronisasi subtotal & berat gram
│   │   └── StoreFooter.tsx               # Footer ramah keluarga, jam pickup, & info kontak resmi
│   └── lib/
│       ├── types.ts                      # Kontrak TypeScript Storefront ↔ BOS (tanpa field HPP/margin)
│       ├── bos-client.ts                 # HTTP client BOS (X-Storefront-Key, HMAC-SHA256, timeout, fail-closed)
│       └── format.ts                     # Formatter Rupiah (IDR), berat gram, & label status stok/order
├── .env.example
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

### 4. Kontrak Integrasi API (Website ↔ Netti BOS)

| Endpoint BFF Storefront | Endpoint Target di Netti BOS | Auth & Keamanan |
|---|---|---|
| `GET /api/storefront/catalog` | `GET /api/storefront/catalog` | `X-Storefront-Key`; cache 30–60 detik (`next.revalidate: 30`); sanitasi zero-HPP |
| `GET /api/storefront/products/:code` | `GET /api/storefront/products/:code` | `X-Storefront-Key`; `cache: 'no-store'` untuk stok real-time |
| `POST /api/storefront/shipping/quote` | `POST /api/storefront/shipping/quote` | `X-Storefront-Key` + HMAC-SHA256; hitung Reguler / Instan / Pickup (`Rp 0`) |
| `POST /api/storefront/orders` | `POST /api/storefront/orders` | `X-Storefront-Key` + HMAC-SHA256 + `requestId` (UUID v4) idempoten |
| `GET /api/storefront/orders/:orderNo` | `GET /api/storefront/orders/:orderNo?phoneLast4=XXXX` | `X-Storefront-Key`; wajib 4 digit terakhir No. WA |

### Skema Tanda Tangan HMAC-SHA256
Untuk setiap permintaan tulis (`POST`):
- Header `X-Storefront-Key`: API key storefront terdaftar di BOS
- Header `X-Storefront-Timestamp`: Unix timestamp (detik)
- Header `X-Storefront-Signature`: `HMAC-SHA256(secret, "${timestamp}.${rawJsonBody}")` dalam format hex
- Header `X-Idempotency-Key`: `requestId` (UUID v4) khusus pembuatan order

---

### 5. Rencana Tahap Selanjutnya (Setelah Scaffold Tahap 2)

1. **Tahap 1 di `e:\Netti\netti-bos`:** Implementasi 6 endpoint `/api/storefront/*` di Netti BOS beserta unit & integration test (0 kebocoran HPP, 0 oversell, validasi `evaluateChannelPriceFloor`, reservasi stok `UTM`).
2. **Integrasi Sandbox (Tahap 2 → 3):** Hubungkan `.env.local` di `website_netti` ke `http://127.0.0.1:3000` (Netti BOS lokal) dan uji alur penuh: Katalog → Detail Produk → Keranjang → Ongkir (Reguler/Instan/Pickup) → Guest Checkout → Webhook Sandbox Payment Gateway → Lacak Pesanan.
3. **UAT & Go-Live (Tahap 3 & 4):** Uji concurrency stok tipis, kadaluarsa reservasi, audit WCAG kontras warna, backup DB POS, dan cutover domain publik atas persetujuan Owner.
