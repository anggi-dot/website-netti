# STYLE — Aturan Visual, UX & Mikro-Interaksi website_netti

> **Sumber:** digabung dari `DESIGN.md` dan `STYLE.md` (keduanya dipindahkan dari root workspace ke folder `aturan/` pada 2026-12-16). Seluruh aturan asli dipertahankan; sesi yang tumpang tindih telah dilebur.
> **Catatan nilai ganda:** dokumen asli memuat dua keluarga nilai untuk token aksen (`#F74D8B`/`#C92D64` di DESIGN dan `#DB2777`/`#BE185D` di STYLE) serta rentang durasi (120–180ms di STYLE, 160–240ms di DESIGN). Keduanya sah untuk konteksnya; pilih nilai yang sudah dipakai komponen terkait dan **jangan** menambah warna/durasi di luar keluarga ini.
> **Status:** ✅ pedoman aktif. Implementasi token di `src/app/globals.css`, ikon di `src/components/icons/StoreIcons.tsx`, motion provider di `src/components/StoreMotionProvider.tsx`.

## 1. Brand Identity, Warna & Proporsi 60:30:10

### 1.1 Token warna (locked)
| Token | Nilai | Fungsi |
|---|---|---|
| `--netti-primary` | `#F74D8B` (STYLE: `#DB2777`) | Aksen utama, tab aktif, focus ring, outline `+ Keranjang`, badge `Bundle` |
| `--netti-cta` | `#C92D64` (STYLE: `#BE185D`) | Tombol CTA utama, teks `#FFFFFF`, WCAG AA ≥ 4.5:1 |
| `--netti-bg` | `#FFFFFF` | Permukaan kartu produk, header, drawer, modal, form |
| `--netti-bg-warm` | `#F8FAFC` | Latar belakang halaman (kanvas netral) |
| `--netti-text` | `#1F2937` (STYLE: `#111827` / `#1E293B`) | Teks utama & nominal Rupiah (`font-weight: 800`, `tabular-nums`) |
| `--netti-text-muted` | `#6B7280` (STYLE: `#64748B`) | Brand label, berat, metadata SKU |
| `--netti-border` | `#E8ECF2` (STYLE: `#E2E8F0`) | Garis pemisah; hover/fokus soft rose `#F1DDE5` / `#F74D8B` |

**Skala slate & keluarga rose (STYLE):**
- Permukaan/netral: `#F8FAFC` kanvas, `#FFFFFF` kartu, `#E2E8F0` garis, `#64748B` teks sekunder, `#0F172A`/`#1E293B` teks utama.
- Soft rose: `#DB2777` primary, `#BE185D` CTA, `#FDF2F8` tint permukaan, `#FCE7F3` hover/border lembut, `#9D174D` teks gelap senada.
- *Layered shadow* halus khusus elemen melayang (Cart Drawer, dropdown pencarian, ConsentBanner, modal).

### 1.2 Aturan warna
- Proporsi **60:30:10** — 60% kanvas netral (`#F8FAFC`), 30% kartu/permukaan + teks (`#FFFFFF`), 10% aksen soft rose untuk CTA/promo/tab aktif/badge.
- **Single Light Theme** — tanpa dark/night mode dan tanpa *animated theme switching*.
- **Von Restorff Effect** — menonjolkan harga jual, potongan voucher/diskon, dan CTA promo lewat kontras tipografi/bobot/aksen soft rose tanpa warna liar di luar sistem.
- Gradien promo terukur: interpolasi `in oklch` terbatas, dengan fallback sRGB standar.
- **4-Point Spacing**: kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32px`).
- **Concentric Border Radius**: `radius_anak = radius_induk - padding` (contoh kartu `16px` + padding `8px` → anak `8px`).

## 2. Tipografi & Ikonografi
- Font tunggal self-hosted: **Plus Jakarta Sans** (400, 500, 600, 700, 800); glif standar **without alternates** (`font-feature-settings: "salt" 0, "ss01" 0, "ss02" 0; font-variant-alternates: normal;`); `font-variant-numeric: tabular-nums` untuk seluruh harga, diskon, qty, berat, kuota, countdown/jadwal promo.
- Ikon tunggal: `@phosphor-icons/react` lewat `src/components/icons/StoreIcons.tsx` (`duotone` untuk kategori/layanan; `regular`/`fill` untuk navigasi). **Dilarang keras** emoji mentah sebagai ikon UI.
- Semua teks deskripsi, syarat promo, dan dokumen legal **rata kiri**; hindari rata tengah paragraf panjang.
- Teks isi `font-weight: 400`; bobot tebal (700–800) khusus judul dan nominal harga utama.
- Judul besar line-height rapat `1.15–1.2`; tombol & label UI **sentence case**; sejajarkan teks & nominal pada *baseline* (`align-items: baseline`).
- Kolom nominal harga/subtotal/diskon/ongkir di keranjang & checkout rata kanan (`text-align: right; font-variant-numeric: tabular-nums;`).

## 3. Motion & Mikro-Interaksi
### 3.1 Kontrak motion (`motion/react` + `sonner`)
- **Durasi:** 120–180ms untuk interaksi umum; 160–240ms untuk tombol/tab/drawer/modal; maks 240ms drawer/sheet; maks 300ms untuk slide hero. Tidak pernah lambat/mengambang.
- **Easing:** `cubic-bezier(0.22, 1, 0.36, 1)` (ease-out exponential) untuk masuk; spring ringan `stiffness: 420, damping: 34` untuk drawer & pill aktif; transisi state tombol `150ms ease-out`.
- **GPU-Only & CLS = 0:** hanya `transform` dan `opacity`; dilarang menganimasikan `height`, `width`, `top`, `left` pada layout utama.
- **Reduced Motion:** wajib menghormati `prefers-reduced-motion` (`<MotionConfig reducedMotion="user">`).
- **Feedback wajib:** aksi `+ Keranjang`, ubah qty, hapus item, salin voucher, klaim voucher, dan status checkout memberi umpan balik `sonner` (posisi `top-center` di HP agar tidak menabrak bottom nav, `bottom-right` di desktop).
- **Celebration moment:** `canvas-confetti` di-import dinamis **hanya** saat pembayaran berhasil di `/checkout`.

### 3.2 Prinsip UX & mikro-interaksi
- **Fitts's Law** — target aksi utama, tombol ikon mobile, tombol tutup drawer, stepper/qty keranjang, dan chip varian minimal **44px**.
- **Jakob's Law** — pola ritel Indonesia yang familiar (top promo bar, header pencarian dominan + poin/member + wishlist + keranjang + akun, hero bento + strip promo + katalog berjenjang).
- **Frequency of Use** — pencarian, kategori cepat, dan tambah ke keranjang selalu mudah dijangkau di layar utama.
- **Doherty Threshold (< 400ms)** — umpan balik instan (wishlist optimistis, tab `layoutId`, skeleton-to-content).
- **Postel's Law** — normalisasi input: WA dengan spasi/tanda hubung/`+62`/`08`, voucher uppercase, alias referral lowercase NFKC.
- **Origin Awareness** — drawer/bottom-sheet/modal muncul dari sisi pemicunya.
- **Labor Illusion** — tampilkan tahapan perhitungan ongkir Biteship/proses pesanan.
- **Change Blindness Mitigation** — sorotan lembut saat voucher aktif, gratis ongkir terbuka, atau atribusi referral diterapkan.
- **Peak-End Rule** — momen konfirmasi saat gratis ongkir tercapai dan pesanan berhasil (hormati `prefers-reduced-motion`).
- **Fling Gesture** — gestur geser cepat pada hero carousel dan swipe-to-action item keranjang mobile.
- **Mikro-interaksi aktif:** *connected progress indicators* (progres subsidi ongkir di Checkout hanya dari voucher `FREE_SHIPPING` yang tervalidasi BOS; bukan kode/target hardcoded); *skeleton-to-content* (`loading.tsx` beranda, katalog, detail produk); *real-time input feedback* (voucher, ongkir, `?ref=alias`); *swipe-to-action* item keranjang (tetap ada tombol Hapus aksesibel); *hold-to-confirm* 700ms + dukungan keyboard untuk klaim voucher & buat pesanan; *animated empty-state transition*.
- **Header behavior:** mobile (<768px) *hide on scroll down / return on scroll up* (`0.3s cubic-bezier(0.22, 1, 0.36, 1)`); desktop (≥768px) *sticky/fixed*.

## 4. Mobile-First Density & Breakpoints
- **Mobile 375–767px:** grid produk **2 kolom** (`gap: 12px`), search bar langsung terlihat, filter lewat slide-up Drawer, sticky Bottom Nav 4 menu (Beranda, Katalog, Keranjang, Lacak), tinggi sentuh minimal `44px`, padding bawah halaman `>= 80px`.
- **Desktop ≥1024px** (max-width `1240px`): grid produk **4 kolom** (`gap: 16px`), header 2 baris dengan search dominan, sidebar filter sticky di kiri katalog.
- **Zero horizontal overflow** di 375, 768, 1024, 1440px.

## 5. Data Integrity & Trust
- **0 Data Fiktif:** tidak ada bintang ulasan palsu, jumlah terjual palsu, atau diskon coret buatan.
- **Live Shopping Sync:** banner/pill *Sedang Live* (TikTok/Shopee/Instagram Live) hanya tampil jika benar-benar diaktifkan Owner dari Netti BOS → Kelola Website Toko.
- **Halaman legal & perusahaan:** `/tentang-kami`, `/kontak`, `/privacy`, `/terms` selalu dapat diakses dari Footer (prasyarat GrabMart, Shopee Live, TikTok, Payment Gateway).
- Semua harga/stok/promo berasal dari BOS; UI jujur menampilkan status bila katalog belum terhubung.

## 6. Sistem Slot Banner Editable (`WebsiteBanner`)
Seluruh banner halaman depan dibaca dinamis dari tabel Prisma `WebsiteBanner` (milik Netti BOS; hanya `isActive = true` dan dalam rentang `startDate`–`endDate`) dengan fallback aman jika kosong:
- `HERO_SLIDER` — carousel utama (kiri desktop, penuh & swipeable/fling mobile).
- `HERO_SIDE_TOP` & `HERO_SIDE_BOTTOM` — 2 banner promo samping di desktop, swipeable di mobile.
- `TRIPLE_ROW` — 3 banner promo sejajar desktop, horizontal swipe mobile.
- `FLASH_SALE_STRIP` — strip promo/kampanye dengan hitung mundur asli dari `endDate`.
- `BOTTOM_COMMUNITY` — ajakan komunitas / Mitra Referral (`?ref=alias`).

## 7. Sumber Komponen & Referensi Terkurasi
Saat membutuhkan pola komponen baru/mikro-interaksi, Agent hanya boleh mengambil dari daftar terkurasi berikut lalu menyesuaikan token ke `#F8FAFC` + aksen soft rose `#F74D8B`:
- **shadcn/ui** (`ui.shadcn.com`) — button, dialog, drawer keranjang, sheet varian mobile, input checkout.
- **motion/react + Motion Primitives atau Animate UI** — pilih **salah satu** pelengkap untuk transisi Cart Drawer, bottom-sheet varian, perubahan state tombol.
- **21st.dev & scrolltide.co/components** — referensi *variant selector*, *quantity stepper*, *promo bar* ringan ramah mobile.
- **cta.gallery** — panduan mikro-copy & tata letak tombol pada slot banner promo, klaim voucher, dan banner Mitra Referral.

## 8. Form, Tombol, Heading & Empty State
- Padding horizontal tombol & kartu lebih lega dari vertikal; CTA utama hero/landing lebih menonjol dengan label aksi spesifik (*sentence case*).
- Jauhkan tombol destruktif (`Hapus`) secara visual dari aksi utama (`Simpan`/`Checkout`).
- Jarak di atas heading section lebih besar daripada ke konten di bawahnya (`margin-top > margin-bottom`).
- Semua form checkout, filter, pendaftaran, dan CMS admin wajib punya `<label>` eksplisit di atas field (bukan hanya placeholder).
- Setiap empty state (keranjang, pencarian, wishlist, lacak/order, daftar banner) wajib punya CTA jelas untuk kembali berbelanja/memulai aksi.

## 9. Anti-Slop & Batasan Performa
- **Dilarang di halaman pembeli:** efek 3D/WebGL, shader, partikel berat, *magnetic button*, *mouse spotlight*, emoji mentah sebagai ikon, data fiktif, dan **drag-and-drop**.
- **Drag-and-drop hanya** di admin CMS banner (`/admin/website/banners`) untuk `sortOrder`, dilengkapi tombol keyboard ↑/↓.
- **GPU-Only & Reduced Motion:** hanya animasikan `transform` & `opacity`, hormati `prefers-reduced-motion`.
- **Dikecualikan di netti.id:** *animated theme switching*, *elastic overscroll* kustom, *selection-aware floating toolbar*, *multi-selection stacking*.
- Target performa: LCP mobile < 2,5 detik; CLS ≈ 0; lihat `PERFORMANCE_BUDGET.md`.

## 10. Peta Implementasi
Token & utility: `src/app/globals.css`; ikon: `src/components/icons/StoreIcons.tsx`; motion provider: `src/components/StoreMotionProvider.tsx`; toast: `sonner`; komponen: `src/components/`.
