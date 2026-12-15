# STYLE.md — Baby Shop by Netti Storefront (`netti.id`)

Dokumen panduan visual, prinsip UX, dan mikro-interaksi resmi untuk cabang website `netti.id` (`website_netti`), selaras penuh dengan `DESIGN.md` dan dipisahkan 100% dari modul POS internal ALPOSIA.

## 1. Visual, Single Light Theme & Proporsi 60:30:10
- **60% Kanvas Netral:** `#F8FAFC` (`--netti-bg-warm`) sebagai latar utama halaman.
- **30% Permukaan Kartu & Teks:** `#FFFFFF` (`--netti-bg`) dengan garis batas tipis `#E8ECF2` (`--netti-border`), teks utama `#111827` / `#1F2937`, dan teks sekunder `#6B7280`.
- **10% Aksen Soft Rose:** `#DB2777` / `#F74D8B` (`--netti-primary`) dan `#BE185D` / `#C92D64` (`--netti-cta`) khusus tombol aksi utama, tab aktif, badge bundle, dan sorotan promo.
- **Single Light Theme:** Tidak menggunakan dark/night mode atau *animated theme switching*.
- **Von Restorff Effect:** Menonjolkan harga jual, potongan voucher/diskon, dan CTA promo utama lewat kontras tipografi, bobot, dan aksen soft rose tanpa menambah warna liar di luar sistem 60:30:10.
- **4-Point Spacing:** Gunakan kelipatan `4px` (`4, 8, 12, 16, 20, 24, 32px`) secara konsisten.
- **Concentric Border Radius:** Radius elemen anak selalu lebih kecil dari radius induk (`radius_anak = radius_induk - padding`, contoh kartu `16px` dengan padding `8px` → thumbnail & tombol anak `8px`).
- **Tipografi & Angka:** Font `Plus Jakarta Sans` self-hosted dengan `font-variant-numeric: tabular-nums` wajib pada seluruh harga, diskon, jumlah item, berat, kuota, dan countdown/jadwal promo.
- **Gradien Promo Terukur:** Jika memakai gradasi pada banner/promo, gunakan interpolasi `in oklch` secara terbatas dengan fallback sRGB standar.
- **Header Behavior:** Mobile (`< 768px`) *hide on scroll down / return on scroll up* (`0.3s cubic-bezier(0.22, 1, 0.36, 1)`); Desktop (`>= 768px`) tetap *sticky/fixed*.

## 2. Prinsip UX & Mikro-Interaksi Ringan
- **Snappy Timing:** Seluruh transisi interaktif cepat dan responsif (`120ms–180ms`, maks `240ms` untuk drawer/sheet).
- **Bigger Hit Areas (*Fitts's Law*):** Elemen aksi utama, tombol ikon mobile, stepper jumlah, dan tombol wishlist/keranjang menyediakan area sentuh nyaman minimal `40–44px`.
- **Jakob's Law:** Mengikuti pola mental toko ritel Indonesia yang familiar (top promo bar, header pencarian dominan + poin/member + wishlist + keranjang + akun, hero bento + strip promo + katalog berjenjang).
- **Frequency of Use:** Pencarian produk, kategori cepat, dan tombol tambah ke keranjang selalu mudah dijangkau di layar utama.
- **Doherty Threshold (< 400ms):** Umpan balik instan pada setiap aksi (toggle wishlist optimistis, filter tab `layoutId`, skeleton-to-content saat memuat data).
- **Postel's Law:** Menerima variasi format input pengguna lalu menormalisasi secara ramah (nomor WhatsApp dengan spasi/tanda hubung/`+62`/`08`, kode voucher otomatis uppercase, alias referral `?ref=alias` otomatis lowercase NFKC).
- **Origin Awareness:** Drawer dan bottom-sheet muncul & menutup dari sisi pemicunya (CartDrawer dari kanan, sheet varian mobile dari bawah, modal preferensi cookie membesar halus dari pusat).
- **Labor Illusion:** Menampilkan tahapan status yang jelas saat menghitung tarif ongkir Biteship atau memproses pesanan agar pengguna merasa proses transparan dan terpercaya.
- **Change Blindness Mitigation:** Sorotan transisi lembut saat voucher aktif, kuota gratis ongkir terbuka, atau atribusi referral (`?ref=alias`) diterapkan agar perubahan langsung terlihat.
- **Peak-End Rule:** Memberikan momen konfirmasi memuaskan saat target gratis ongkir tercapai dan saat pesanan berhasil dibuat/terbayar (menghormati `prefers-reduced-motion`).
- **Fling Gesture:** Mendukung gestur geser cepat berbasis kecepatan (*fling*) pada hero banner carousel dan *swipe-to-action* item keranjang di mobile.

## 3. Anti-Slop & Batasan Performa
- **Dilarang di Halaman Pembeli:** Efek 3D/WebGL, shader, partikel berat, *magnetic button*, *mouse spotlight*, emoji mentah sebagai ikon, data fiktif (ulasan/bintang/terjual palsu), serta **drag-and-drop di halaman pembeli**.
- **Drag-and-Drop Khusus Admin CMS:** *Drag-and-drop* hanya diperbolehkan pada halaman admin CMS banner (`/admin/website/banners`) untuk mengatur urutan tayang (`sortOrder`), dilengkapi tombol keyboard ↑/↓.
- **GPU-Only & Reduced Motion:** Hanya animasikan `transform` & `opacity` dan wajib menghormati `prefers-reduced-motion`.

## 4. Sistem Slot Banner Editable (`WebsiteBanner`)
Seluruh banner halaman depan dibaca dinamis dari tabel Prisma `WebsiteBanner` (hanya `isActive = true` dan masuk rentang `startDate`–`endDate`), dengan *fallback* aman jika kosong:
- `HERO_SLIDER` — Carousel banner utama (kiri di desktop, penuh & swipeable/fling di mobile).
- `HERO_SIDE_TOP` & `HERO_SIDE_BOTTOM` — 2 banner promo samping di desktop, swipeable rapi di mobile.
- `TRIPLE_ROW` — 3 banner promo sejajar di desktop, horizontal swipeable di mobile.
- `FLASH_SALE_STRIP` — Strip promo / kampanye spesial dengan hitung mundur asli terikat `endDate` database.
- `BOTTOM_COMMUNITY` — Banner ajakan komunitas / Mitra Referral (`?ref=alias`).

## 5. Presisi Tipografi, Warna Slate/Rose, Form, Tombol & Empty State
- **Tipografi & Penjajaran Angka:**
  - Seluruh teks deskripsi, syarat promo, dan dokumen legal wajib rata kiri (`text-align: left`); hindari rata tengah pada paragraf panjang.
  - Teks isi memakai bobot reguler (`font-weight: 400`); bobot tebal (`700–800`) dibatasi khusus judul dan nominal harga utama.
  - Judul besar memakai *line-height* rapat (`1.15–1.2`), gunakan *sentence case* pada tombol & label UI, sejajarkan teks & nominal harga pada *baseline* (`align-items: baseline`), dan buat kolom nominal harga/subtotal/diskon/ongkir di keranjang & checkout rata kanan (`text-align: right; font-variant-numeric: tabular-nums;`).
- **Skala Warna Slate & Satu Keluarga Aksen Soft Rose:**
  - Permukaan & abu-abu bernuansa dingin/slate: `#F8FAFC` (kanvas), `#FFFFFF` (kartu), `#E2E8F0` (garis batas), `#64748B` (teks sekunder), `#0F172A` / `#1E293B` (teks utama).
  - Satu keluarga aksen *soft rose*: `#DB2777` (primary), `#BE185D` (CTA), `#FDF2F8` (tint permukaan), `#FCE7F3` (hover/border lembut), dan `#9D174D` (teks gelap senada di atas permukaan berwarna).
  - *Layered shadow* halus khusus pada elemen melayang (*Cart Drawer*, dropdown pencarian, *ConsentBanner*, dan modal).
- **Tombol, Jarak Heading, Form & Empty State:**
  - Padding horizontal tombol & kartu lebih lega daripada padding vertikal; CTA utama di bagian hero/landing lebih menonjol dengan label aksi spesifik (*sentence case*).
  - Jauhkan tombol destruktif (`Hapus`) secara visual dari tombol aksi utama (`Simpan` / `Checkout`).
  - Jarak di atas *heading* section lebih besar daripada jarak ke konten di bawahnya (`margin-top > margin-bottom`).
  - Seluruh form checkout, filter, pendaftaran, dan CMS admin wajib memiliki `<label>` eksplisit di atas field (bukan hanya *placeholder*).
  - Setiap *empty state* (keranjang, pencarian, wishlist, pelacakan/order, daftar banner) wajib menyediakan tombol CTA jelas untuk kembali berbelanja / memulai aksi.
