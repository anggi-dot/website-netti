---
name: sea-ecommerce-ui
description: Panduan desain & arsitektur UI e-commerce Asia Tenggara (pola Lilla.id / Sociolla / Tokopedia) yang dipadukan dengan standar teknis Next.js modern, design tokens, dan aturan anti-pattern UI untuk Baby Shop by Netti (#F74D8B, Plus Jakarta Sans, 0 data fiktif). Gunakan skill ini setiap kali merancang, membangun, atau mengaudit halaman storefront, kartu produk, katalog, keranjang, checkout, atau aset visual di website_netti.
---

# SEA E-Commerce UI — Baby Shop by Netti

Skill ini menggabungkan **best practices teknis frontend e-commerce** (disarikan dari *awesome-ecommerce-skills*, *ui-ux-design-pro-skill*, dan *ui-ux-pro-max*) dengan **kepadatan UX e-commerce Asia Tenggara** (*Lilla.id*, *Sociolla*, *Tokopedia*) — **bukan** gaya minimalis polos ala US.

---

## 1. Identitas Brand Terkunci (Baby Shop by Netti)

| Token | Nilai | Penggunaan |
|---|---|---|
| `--netti-primary` | `#F74D8B` | Aksen utama brand, tab aktif, border fokus, outline tombol `+ Keranjang`, badge `Bundle` |
| `--netti-cta` | `#C92D64` | Tombol CTA utama dengan teks `#FFFFFF` (memenuhi kontras WCAG ≥ 4.5:1) |
| `--netti-bg` | `#FFFFFF` | Permukaan kartu produk, header, drawer, form |
| `--netti-bg-warm` | `#F8FAFC` | Latar belakang halaman modern bersih (`#F8FAFC` + aksen soft rose `#F74D8B`) |
| `--netti-text` | `#1F2937` | Teks utama & nominal harga Rupiah |
| `--netti-text-muted` | `#6B7280` | Nama brand kecil, metadata berat/SKU, subteks |
| `--netti-border` | `#F1DDE5` | Garis pemisah kartu, input, & panel |

- **Tipografi:** `Plus Jakarta Sans` (self-hosted `@fontsource/plus-jakarta-sans`), *leading-tight* untuk judul, *leading-normal* untuk isi.
- **Ikonografi:** Wajib menggunakan ikon SVG konsisten (`@phosphor-icons/react`). **Dilarang keras** menggunakan emoji mentah (🛒, ⭐, 🔥) sebagai ikon UI.
- **Logo:** Gunakan aset logo resmi di `/brand/` tanpa digambar ulang atau diubah proporsinya.
- **Integritas Data — 0 Data Fiktif:** Dilarang keras menampilkan rating bintang palsu, jumlah terjual palsu, ulasan palsu, harga coret fiktif, atau stok buatan. Seluruh harga, varian, dan status stok wajib berasal dari Netti POS.

---

## 2. Prinsip Anti-Polos (Kepadatan SEA Mobile-First)

Pelanggan baby shop di Asia Tenggara (>80% mobile) mengharapkan informasi padat, cepat dipindai, dan mudah dijangkau ibu jari:

1. **Grid Responsif Terkunci:**
   - **Mobile (`375px–767px`):** Grid katalog **2 kolom** (`gap: 12px`), produk langsung terlihat di *above the fold*.
   - **Desktop (`≥ 768px` / `1024px` / `1440px`):** Grid katalog **4 kolom** (`gap: 16px`), max-width kontainer `1240px`.
   - Nol *horizontal page overflow* di semua viewport (`375px`, `768px`, `1024px`, `1440px`).
2. **Header 2 Baris (Desktop) & Pencarian Dominan:**
   - Baris atas: Logo Netti + **Search Bar dominan** + Lacak Pesanan + Keranjang ber-badge (membuka *slide-out Cart Drawer*).
   - Baris bawah (desktop): Sub-navigasi cepat (*Semua Kategori*, *Semua Brand*, *Paket Bundle*, *Produk Baru*).
3. **Struktur Beranda Berkonversi Tinggi:**
   - **Hero Banner Carousel** (`rounded-2xl`, rasio 16:9 / 1600×900 WebP).
   - **Strip Layanan 3 Kolom** (Kirim Instan GoSend/Grab, Ambil di Toko Rp 0, Stok Real-Time POS).
   - **Horizontal Scroll / Grid Kategori Kebutuhan** & **Etalase Brand Resmi** (logo brand dengan fallback kartu teks bersih jika `logoUrl` kosong/gagal).
   - **Rak Produk Kurasi Horizontal** (*Produk Pilihan Bunda* & *Paket Bundle Hemat*).
4. **Filter Katalog Tanpa Menghalangi Produk:**
   - Desktop: **Sidebar Filter di kiri** (sticky) + 4 kolom produk di kanan.
   - Mobile: **Tombol & Drawer Filter** agar 2 kolom produk langsung terlihat di atas layar.
5. **Navigasi & Aksi Sticky di Mobile:**
   - **Sticky Bottom Nav (4 menu terkunci):** `Beranda`, `Kategori`, `Keranjang` (badge jumlah), `Lacak Pesanan`.
   - **Sticky Bottom CTA di Detail Produk (Mobile):** Tombol `+ Keranjang` dan `Beli Sekarang` selalu menempel di bawah layar HP dengan tinggi sentuh ≥ `44px`.

---

## 3. Anatomi Kartu Produk Konversi Tinggi

Setiap kartu produk (*Product Card*) wajib mengikuti urutan visual ketat berikut:

1. **Foto Produk 1:1 (`rounded-xl`, `aspect-ratio: 1/1`):**
   - Memuat versi **Thumb WebP (`400×400 px`, `< 50 KB`)** dengan `loading="lazy"` dan dimensi eksplisit (`width=400`, `height=400`) agar **CLS = 0**.
   - **Badge Sudut Kiri Atas:** `Bundle` (latar `#F74D8B`, teks `#FFFFFF`) jika `isBundle`, atau `Stok Terbatas` jika `stockStatus === 'LIMITED'`.
2. **Urutan Teks Rapi (Atas → Bawah):**
   - **Nama Brand:** Uppercase kecil, `0.7rem`, `#6B7280`.
   - **Nama Produk:** Maksimal **2 baris** (`line-clamp-2`, tinggi seragam agar baris tombol sejajar).
   - **Harga Kanal WEBSITE:** Tebal (`800`), `#1F2937`, format `Rp XX.XXX`.
   - **Status Stok Real-Time:** Pill kecil (`Tersedia`, `Stok Terbatas`, atau `Stok Habis`).
3. **Aksi Langsung di Kartu:**
   - Tombol **`+ Keranjang`** penuh lebar di bawah kartu: outline `#F74D8B`, teks `#F74D8B`; saat hover solid `#F74D8B` teks `#FFFFFF`; langsung menambah item & membuka *Cart Drawer*.

---

## 4. Arsitektur Frontend, Performa & Optimasi Gambar

- **Batas Server vs Client (Next.js App Router):** Pengambilan data katalog, detail produk, dan autentikasi `X-Storefront-Key` / HMAC-SHA256 **wajib di Server Components / Route Handlers** (tidak pernah membocorkan secret via `NEXT_PUBLIC_`). Client Components hanya untuk interaktivitas (Cart Drawer, varian, carousel, filter drawer, checkout).
- **Target LCP Mobile < 2,5 Detik & Tajam di Retina/AMOLED:**
  - Katalog/Grid memakai **Thumb WebP (`400×400 px`, `< 50 KB`)**.
  - Detail Produk memakai **Full WebP (`1080×1080 px`, `< 250 KB`)** dengan `srcSet` (`400w`, `1080w`) dan `sizes`.
  - Seluruh foto produk diproses dengan `fit: 'contain'` berlatar `#FFFFFF` agar kemasan produk tidak pernah terpotong.
- **Spacing & Aksesibilitas:** Skala spasi kelipatan `4px/8px`; target sentuh tombol/chip minimal `44×44px` di mobile dengan jarak antar-tombol minimal `8px`; rasio kontras teks ≥ `4.5:1`.

---

## 5. Sistem & Penempatan Ikon (`@phosphor-icons/react`)

Seluruh halaman dan komponen wajib mengambil ikon dari modul terpusat `src/components/icons/StoreIcons.tsx` dan dibungkus `StoreIconProvider` (`IconContext.Provider`) di `src/app/layout.tsx`:

| Area UI | Ikon & Ukuran | Weight & Warna | Penempatan & Wadah |
|---|---|---|---|
| **Header & Search** | `MagnifyingGlass` **`18px`** | `regular` (`#6B7280`) | Di **dalam** search bar di sebelah kiri input (`gap: 8px`) |
| **Keranjang Header** | `ShoppingBag` **`22px`** | `regular` (`#1F2937`) | Badge jumlah item `#F74D8B` di **pojok kanan atas ikon** (`top: -7px; right: -9px`) |
| **Mobile Bottom Nav** | **`22px`** di atas label **`11px`** | Tidak aktif: `regular` (`#6B7280`) · Aktif: `fill` (`#F74D8B`) | 4 menu terkunci: `Beranda`, `Kategori`, `Keranjang` (badge `#F74D8B` di pojok kanan atas ikon), `Lacak Pesanan` |
| **Kategori & Strip Layanan Beranda** | **`28px`** | `duotone` (`#F74D8B`) | Di dalam wadah `StoreIconTile` (`56×56px` / `w-14 h-14`, `rounded-2xl`, `bg-[#FFF0F6]`) |
| **Tombol & CTA** | **`18px`** | Mengikuti warna teks tombol | Ikon aksi di **kiri teks** (`inline-flex items-center gap-2`); ikon panah (`ArrowRight`) di **kanan teks** |

---

## 6. Daftar Anti-Pattern UI (Wajib Dihindari)

- ❌ **Layout minimalis kosong ala US** dengan ruang kosong berlebihan sehingga produk baru terlihat setelah scroll jauh.
- ❌ **Emoji sebagai ikon** (ganti semua dengan SVG `@phosphor-icons/react`).
- ❌ **Data fiktif** (bintang 4.9 palsu, "Terjual 1rb+" palsu, diskon coret buatan).
- ❌ **Interaksi hover-only** pada mobile (tombol `+ Keranjang` dan varian wajib selalu terlihat tanpa perlu hover).
- ❌ **Layout shift (CLS > 0.1)** akibat gambar tanpa `aspect-ratio: 1/1` atau dimensi eksplisit.
- ❌ **Gambar rusak (*broken image*)** pada produk atau logo brand — wajib memiliki fallback bersih.
- ❌ **State tanpa umpan balik** — setiap klik checkout, cek ongkir, dan tambah keranjang wajib menampilkan status *loading* atau konfirmasi jelas.

---

## 7. Sumber Komponen & Referensi Terkurasi (`netti.id`)

Saat membutuhkan pola komponen baru atau referensi mikro-interaksi, Agent hanya boleh mengambil dari daftar terkurasi berikut (lalu wajib menyesuaikan tokennya ke `#F8FAFC` + aksen soft rose `#F74D8B` di bagian 1):

- **Komponen Dasar (`shadcn/ui` — `ui.shadcn.com`):** Fondasi utama untuk button, dialog, drawer keranjang, sheet varian mobile, dan input checkout.
- **Transisi & Mikro-Interaksi (`motion/react` + `Motion Primitives` atau `Animate UI`):** Pilih salah satu pelengkap saja untuk transisi halus Cart Drawer, bottom-sheet varian produk di mobile, atau perubahan state tombol (`150ms ease-out`).
- **Inspirasi Pola E-Commerce (`21st.dev` & `scrolltide.co/components`):** Rujukan untuk pola *variant selector*, *quantity stepper*, atau *promo bar* yang ringan dan ramah mobile.
- **Referensi Tombol Ajakan / CTA (`cta.gallery`):** Panduan mikro-copy dan tata letak tombol pada slot banner promo editable, tombol klaim voucher, dan banner ajakan program **Mitra Referral (`?ref=alias`)**.

---

## 9. Presisi Visual & Mikro-Interaksi Tambahan (`netti.id`)

- **Layout & Warna:** Terapkan *4-point spacing*, *concentric border radius* (radius anak < radius induk), proporsi warna *60:30:10* (`#F8FAFC` & permukaan netral, aksen *soft rose* untuk CTA/promo), serta kontras & hierarki tipografi yang jelas. Jika memakai gradasi promo, gunakan interpolasi `in oklch` secara terbatas.
- **Mikro-Interaksi Aktif:** *Connected progress indicators* (gratis ongkir & poin/tier), *skeleton-to-content transition*, *real-time input feedback* (voucher, ongkir, kode `?ref=alias`), *swipe-to-action* pada item keranjang di mobile, *hold-to-confirm* untuk aksi sensitif/tukar poin/klaim, dan *animated empty-state transition*—selain mikro-interaksi ringan yang sudah disepakati sebelumnya.
- **Dikecualikan di `netti.id`:** *Animated theme switching* (tidak ada dark/night mode), *elastic overscroll* kustom, *selection-aware floating toolbar*, dan *multi-selection stacking*.
