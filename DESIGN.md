# DESIGN.md — Baby Shop by Netti Storefront (`website_netti`)

Standar desain resmi untuk mencegah tampilan generik ("AI look") dan menjaga kualitas e-commerce Asia Tenggara berkonversi tinggi (mengacu `Lilla.id` / `Sociolla` / `Tokopedia`), dipadukan dengan disiplin micro-interaction (Emil Kowalski) dan 62-rule visual critique (Impeccable).

## 1. Brand Identity & Color Tokens (Locked)

- `--netti-primary`: `#F74D8B` — Aksen utama, tab aktif, focus ring, outline `+ Keranjang`, badge `Bundle`
- `--netti-cta`: `#C92D64` — Tombol CTA utama dengan teks `#FFFFFF` (WCAG AA contrast >= 4.5:1)
- `--netti-bg`: `#FFFFFF` — Permukaan kartu produk, header, drawer, modal, form
- `--netti-bg-warm`: `#F8FAFC` — Latar belakang halaman modern bersih (`#F8FAFC` + aksen soft rose `#F74D8B`)
- `--netti-text`: `#1F2937` — Teks utama & nominal harga Rupiah (`font-weight: 800`, `font-variant-numeric: tabular-nums`)
- `--netti-text-muted`: `#6B7280` — Brand label, berat, metadata SKU
- `--netti-border`: `#E8ECF2` — Garis pemisah tipis bersih dengan hover/fokus soft rose `#F1DDE5` / `#F74D8B`

## 2. Typography & Iconography

- Font tunggal self-hosted: `Plus Jakarta Sans` (`400`, `500`, `600`, `700`, `800`), `tabular-nums` untuk seluruh nominal harga, qty, dan berat.
- Ikon tunggal: `@phosphor-icons/react` lewat `src/components/icons/StoreIcons.tsx` (`duotone` untuk kategori/layanan, `regular`/`fill` untuk navigasi). **Dilarang keras** memakai emoji mentah sebagai ikon UI.

## 3. Motion & Micro-Interaction Contract (`motion/react` + `sonner`)

- **Durasi:** Cepat dan tegas (`160ms–240ms` untuk tombol, tab, drawer, modal; `300ms` maks untuk slide hero). Tidak pernah lambat/mengambang.
- **Easing:** `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out exponential) untuk masuk, spring ringan (`stiffness: 420, damping: 34`) untuk drawer & pill aktif.
- **GPU-Only & CLS = 0:** Hanya animasi `transform` dan `opacity`. Dilarang menganimasikan `height`, `width`, `top`, `left` pada layout utama.
- **Reduced Motion:** Wajib menghormati `prefers-reduced-motion` (`<MotionConfig reducedMotion="user">`).
- **Feedback Wajib:** Setiap aksi `+ Keranjang`, ubah qty, hapus item, salin voucher, dan status checkout wajib memberi umpan balik lewat `sonner` toast (posisi `top-center` di HP agar tidak menabrak Mobile Bottom Nav, `bottom-right` di desktop).
- **Celebration Moment:** `canvas-confetti` di-import secara dinamis *hanya* saat pembayaran pesanan berhasil di `/checkout`.

## 4. Mobile-First Density & Breakpoints

- Mobile (`375px–767px`): Grid produk **2 kolom** (`gap: 12px`), search bar langsung terlihat, Filter lewat slide-up Drawer, Sticky Bottom Nav 4 menu (`Beranda`, `Katalog`, `Keranjang`, `Lacak`) dengan tinggi sentuh minimal `44px`, padding bawah halaman `>= 80px` agar tidak tertutup bottom nav.
- Desktop (`>= 1024px`, max-width `1240px`): Grid produk **4 kolom** (`gap: 16px`), Header 2 baris dengan search dominan, Sidebar filter sticky di kiri katalog.
- Zero horizontal overflow di `375px`, `768px`, `1024px`, dan `1440px`.

## 5. Data Integrity & Trust

- **0 Data Fiktif:** Tidak ada bintang ulasan palsu, jumlah terjual palsu, atau diskon coret buatan.
- **Live Shopping Sync:** Banner/Pill *Sedang Live* (TikTok Live / Shopee Live / Instagram Live) hanya tampil jika benar-benar diaktifkan oleh Owner dari `Netti BOS → Kelola Website Toko`.
- **Halaman Legal & Perusahaan:** `/tentang-kami`, `/kontak`, `/privacy`, `/terms` wajib selalu dapat diakses dari Footer (prasyarat GrabMart, Shopee Live, TikTok, & Payment Gateway).

## 7. Sumber Komponen & Referensi Terkurasi (`netti.id`)

Saat membutuhkan pola komponen baru atau referensi mikro-interaksi, Agent hanya boleh mengambil dari daftar terkurasi berikut (lalu wajib menyesuaikan tokennya ke `#F8FAFC` + aksen soft rose `#F74D8B` di bagian 1):

- **Komponen Dasar (`shadcn/ui` — `ui.shadcn.com`):** Fondasi utama untuk button, dialog, drawer keranjang, sheet varian mobile, dan input checkout.
- **Transisi & Mikro-Interaksi (`motion/react` + `Motion Primitives` atau `Animate UI`):** Pilih salah satu pelengkap saja untuk transisi halus Cart Drawer, bottom-sheet varian produk di mobile, atau perubahan state tombol (`150ms ease-out`).
- **Inspirasi Pola E-Commerce (`21st.dev` & `scrolltide.co/components`):** Rujukan untuk pola *variant selector*, *quantity stepper*, atau *promo bar* yang ringan dan ramah mobile.
- **Referensi Tombol Ajakan / CTA (`cta.gallery`):** Panduan mikro-copy dan tata letak tombol pada slot banner promo editable, tombol klaim voucher, dan banner ajakan program **Mitra Referral (`?ref=alias`)**.

## 9. Presisi Visual & Mikro-Interaksi Tambahan (`netti.id`)

- **Layout & Warna:** Terapkan *4-point spacing* (`4px/8px/12px/16px/20px/24px/32px`), *concentric border radius* (`radius_anak = radius_induk - padding`), proporsi warna **60:30:10** (`#F8FAFC` & permukaan netral, `#FFFFFF` kartu & teks gelap, aksen *soft rose* `#F74D8B` / `#C92D64` untuk CTA/promo), serta kontras & hierarki tipografi yang jelas. Jika memakai gradasi promo, gunakan interpolasi `in oklch` secara terbatas.
- **Mikro-Interaksi Aktif:**
  - *Connected progress indicators* (progres Gratis Ongkir `Rp 150.000` di Cart Drawer & Checkout).
  - *Skeleton-to-content transition* (`loading.tsx` di beranda, katalog, & detail produk dengan transisi halus).
  - *Real-time input feedback* (validasi langsung voucher, ongkir, & kode `?ref=alias`).
  - *Swipe-to-action* pada item keranjang di mobile (geser kiri untuk hapus, tetap mendukung tombol Hapus aksesibel).
  - *Hold-to-confirm* (`700ms` tahan tombol dengan indikator progres, plus dukungan keyboard) untuk aksi klaim voucher & konfirmasi buat pesanan.
  - *Animated empty-state transition* (keranjang kosong & pencarian katalog tanpa hasil).
- **Dikecualikan di `netti.id`:** *Animated theme switching* (tidak ada dark/night mode), *elastic overscroll* kustom, *selection-aware floating toolbar*, dan *multi-selection stacking*.
