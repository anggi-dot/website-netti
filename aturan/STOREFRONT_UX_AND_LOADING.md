# STOREFRONT UX & LOADING — website_netti

> Status: ✅ Implementasi UI ada di `src/app` & `src/components`. Diperbarui: 2026-12-19.

## Peta halaman pembeli
| Halaman | Path | Catatan |
|---|---|---|
| Beranda | `/` | Hero bento, slot banner, promo bar, kategori, brand, katalog, referral, live shopping; segalanya fallback aman |
| Katalog | `/katalog` | Filter kategori/brand/harga/tersedia; loading skeleton |
| Detail produk | `/produk/[code]` | Galeri, varian, stok, qty, +keranjang / beli sekarang |
| Keranjang | `/keranjang` | Item, voucher, subsidi ongkir (dari voucher BOS) |
| Checkout | `/checkout` | Guest checkout, ongkir, voucher, consent legal, hold-to-confirm, Midtrans |
| Lacak | `/lacak` | Cari nomor order + verifikasi WA |
| Wishlist | `/wishlist` | Berbasis localStorage perangkat |
| Daftar akun | `/daftar` | Form pendaftaran (nama, WA, consent) |
| Member | `/member` | Halaman informasi langganan Netti Club |
| Brand/statis/legal | `/brand`, `/tentang-kami`, `/kontak`, `/legal/*` | `/privacy` & `/terms` redirect permanen |

## Loading, error, motion
- `src/app/loading.tsx`, `src/app/katalog/loading.tsx`, `src/app/produk/[code]/loading.tsx` — skeleton/to-content transition.
- `src/app/error.tsx`, `src/app/global-error.tsx` — error boundary.
- `StoreMotionProvider` + `motion/react`; `MotionConfig reducedMotion="user"`.
- Animasi hanya `transform`/`opacity`; durasi mengikuti `STYLE.md`.
- Overlay `BrandSplashLoader` 820ms dihapus; hanya `NettiWordmarkLoader` yang tersisa untuk fallback route `loading.tsx`.

## Komponen UX kunci
- `StoreHeader`, `MobileBottomNav`, `CartDrawer` (lazy via `LazyCartDrawer`), `FreeShippingProgress`, `QuantityStepper`, `HoldToConfirmButton`.
- `HeroBentoSection`, `PromoBannerSlots`, `FlashSaleStripBanner`/`TripleRowBanners`/`BottomCommunityBanner`, `PromoCountdown`, `LiveShoppingBanner`. (`HeroCarousel` mati dihapus.)
- `ConsentBanner` + `CookieSettingsButton`, `ReferralCapture`, `FloatingPromoWidgets`, `WishlistContext`, `CartContext`.
- `ProductCard`, `CatalogFilterShell`, `ProductDetailClient`, `AnimatedEmptyState`.

## Aturan UX
Ikuti `STYLE.md`/`DESIGN.md` (token, mobile-first, anti-slop). Harga & status selalu dari data; jangan tampilkan angka fiktif. Sediakan `aria-label`/fokus keyboard pada kontrol penting.

## Yang belum ada
- E2E Playwright sudah ada (`e2e/storefront.spec.ts`, 390×844 & 1440×900) dengan mock BOS; belum menggantikan uji BOS/Midtrans produksi.
- Loading state halaman selain beranda/katalog/produk belum diverifikasi menyeluruh; LCP/CLS numerik belum diukur dengan Lighthouse.
