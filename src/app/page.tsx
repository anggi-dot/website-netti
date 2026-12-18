import Link from "next/link";
import {
  ArrowRight,
  Baby,
  CheckCircle,
  Gift,
  Lightning,
  Sparkle,
  Storefront,
  StoreIconTile,
} from "@/components/icons/StoreIcons";
import { BosConnectorError, fetchStorefrontCatalog } from "@/lib/bos-client";
import { isBannerInSchedule } from "@/lib/banner-schema";
import { readStudioConfig } from "@/lib/studio-store";
import { sanitizeClientHref } from "@/lib/url-safe";
import { BrandCard } from "@/components/BrandCard";
import { EditorialSpotlightSection } from "@/components/EditorialSpotlightSection";
import { FloatingPromoWidgets } from "@/components/FloatingPromoWidgets";
import { HeroBentoSection } from "@/components/HeroBentoSection";
import { HomeCategoryShowcase } from "@/components/HomeCategoryShowcase";
import { LiveShoppingBanner } from "@/components/LiveShoppingBanner";
import { PromoBar } from "@/components/PromoBar";
import {
  BottomCommunityBanner,
  FlashSaleStripBanner,
  TripleRowBanners,
} from "@/components/PromoBannerSlots";
import { ProductCard } from "@/components/ProductCard";
import { ReferralBanner } from "@/components/ReferralBanner";
import type {
  StorefrontCatalogResponse,
  StorefrontProductSummary,
  WebsiteLayoutSection,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const HOME_SHELF_LIMIT = 8;
const HOME_SPOTLIGHT_LIMIT = 4;
const DEFAULT_LAYOUT_SECTIONS: WebsiteLayoutSection[] = [
  { id: "sec-hero", type: "HERO_BENTO", title: "Banner Utama", bgTheme: "white", isActive: true },
  { id: "sec-triple", type: "TRIPLE_BANNERS", title: "Promo Pilihan 3 Kolom", bgTheme: "white", isActive: true },
  { id: "sec-service", type: "SERVICE_STRIP", title: "Layanan Unggulan", bgTheme: "white", isActive: true },
  {
    id: "sec-new-arrivals",
    type: "PRODUCT_SHELF",
    title: "Baru Masuk & Terlaris di Netti",
    subtitle: "Pilihan skincare, mandi & kebutuhan si kecil yang paling sering diburu Bunda.",
    badge: "Baru!",
    ctaLabel: "Lihat semua",
    ctaUrl: "/katalog",
    onlyNew: true,
    bgTheme: "blush-peach",
    isActive: true,
  },
  { id: "sec-flash", type: "FLASH_SALE", title: "Strip Promo Aktif", bgTheme: "white", isActive: true },
  { id: "sec-categories", type: "CATEGORIES", title: "Kategori Kebutuhan Bayi", bgTheme: "white", isActive: true },
  {
    id: "sec-spotlight-gifting",
    type: "EDITORIAL_SPOTLIGHT",
    title: "Kado & Bundle Bunda",
    subtitle: "Paket perlengkapan perawatan bayi lebih hemat, praktis untuk harian maupun kado lahiran.",
    badge: "Pilihan kado",
    ctaLabel: "Lihat semua bundle",
    ctaUrl: "/katalog?bundle=true",
    onlyBundle: true,
    bgTheme: "soft-lilac",
    isActive: true,
  },
  { id: "sec-brands", type: "BRANDS", title: "Etalase Brand Resmi", bgTheme: "white", isActive: true },
  { id: "sec-showcase", type: "CATEGORY_SHOWCASE", title: "Semua Koleksi untuk Si Kecil", bgTheme: "cool-slate", isActive: true },
  { id: "sec-account-member", type: "ACCOUNT_MEMBER", title: "Akun Gratis & Member Bulanan", bgTheme: "soft-rose", isActive: true },
  { id: "sec-community", type: "COMMUNITY_REFERRAL", title: "Komunitas & Mitra Bunda", bgTheme: "white", isActive: true },
];

function filterProductsForSection(
  sec: WebsiteLayoutSection,
  regularProducts: StorefrontProductSummary[],
  bundleProducts: StorefrontProductSummary[],
  allItems: StorefrontProductSummary[],
): StorefrontProductSummary[] {
  let pool: StorefrontProductSummary[];
  if (sec.onlyBundle) {
    if (bundleProducts.length >= 4) {
      pool = bundleProducts;
    } else {
      const seen = new Set(bundleProducts.map((p) => p.code));
      pool = [
        ...bundleProducts,
        ...regularProducts.filter((p) => !seen.has(p.code)),
      ];
    }
  } else {
    pool = regularProducts.length > 0 ? regularProducts : allItems;
  }

  if (sec.filterCategory?.trim()) {
    const target = sec.filterCategory.trim().toLowerCase();
    const matched = allItems.filter((p) => p.category.toLowerCase().includes(target));
    if (matched.length > 0) pool = matched;
  }

  if (sec.filterBrand?.trim()) {
    const target = sec.filterBrand.trim().toLowerCase();
    const matched = allItems.filter((p) => p.brand.toLowerCase().includes(target));
    if (matched.length > 0) pool = matched;
  }

  return pool;
}

export default async function HomePage() {
  let catalog: StorefrontCatalogResponse | null = null;
  let connectorMessage: string | null = null;

  // Read isolated Website Studio layout & pop-up config (decoupled from ALPOSIA POS)
  const [studioConfig, catalogResult] = await Promise.all([
    readStudioConfig(),
    fetchStorefrontCatalog()
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: null as StorefrontCatalogResponse | null,
        error:
          err instanceof BosConnectorError
            ? err.message
            : "Katalog produk sedang disiapkan, silakan muat ulang sebentar lagi.",
      })),
  ]);
  catalog = catalogResult.data;
  connectorMessage = catalogResult.error;

  const allItems = catalog?.items ?? [];
  const regularRaw = allItems.filter((p) => !p.isBundle);
  const bundleProducts = allItems.filter((p) => p.isBundle);

  // Representative product thumbnail per brand (used until official brand logos are uploaded)
  const brandThumbMap = new Map<string, string>();
  for (const item of allItems) {
    const key = (item.brand || "").trim().toLowerCase();
    if (key && item.thumbnailUrl && !brandThumbMap.has(key)) {
      brandThumbMap.set(key, item.thumbnailUrl);
    }
  }

  // Round-robin interleave by brand so homepage shelves showcase all brands evenly
  const byBrand = new Map<string, typeof regularRaw>();
  for (const item of regularRaw) {
    const b = item.brand || "Lainnya";
    const list = byBrand.get(b) ?? [];
    list.push(item);
    byBrand.set(b, list);
  }
  const regularProducts: typeof regularRaw = [];
  let added = true;
  let round = 0;
  while (added) {
    added = false;
    for (const list of byBrand.values()) {
      if (round < list.length) {
        regularProducts.push(list[round]);
        added = true;
      }
    }
    round++;
  }

  // Group active, scheduled WebsiteBanner records by position
  const now = new Date();
  const activeWebsiteBanners = (catalog?.websiteBanners ?? []).filter((b) =>
    isBannerInSchedule(b, now),
  );
  const heroSlides = activeWebsiteBanners.filter((b) => b.position === "HERO_SLIDER");
  const heroSideTop = activeWebsiteBanners.find((b) => b.position === "HERO_SIDE_TOP") ?? null;
  const heroSideBottom = activeWebsiteBanners.find((b) => b.position === "HERO_SIDE_BOTTOM") ?? null;
  const tripleRowBanners = activeWebsiteBanners.filter((b) => b.position === "TRIPLE_ROW");
  const flashSaleStrip =
    activeWebsiteBanners.find((b) => b.position === "FLASH_SALE_STRIP") ?? null;
  const bottomCommunity =
    activeWebsiteBanners.find((b) => b.position === "BOTTOM_COMMUNITY") ?? null;

  // Dynamic Modular Layout Sections controlled from isolated Website Studio (/admin/website/studio)
  const activeSections = (
    studioConfig.layoutSections.length > 0
      ? studioConfig.layoutSections
      : DEFAULT_LAYOUT_SECTIONS
  ).filter((s) => s.isActive);

  function renderSectionBody(sec: WebsiteLayoutSection): React.ReactNode {
    switch (sec.type) {
      case "HERO_BENTO":
        return (
          <div className="home-top-stack">
            <div className="home-promo-slot">
              <PromoBar vouchers={catalog?.promoVouchers} />
            </div>
            <div className="home-hero-slot">
              <HeroBentoSection
                heroSlides={heroSlides}
                sideTop={heroSideTop}
                sideBottom={heroSideBottom}
                legacyBanners={catalog?.banners ?? []}
              />
            </div>
          </div>
        );

      case "TRIPLE_BANNERS":
        if (tripleRowBanners.length === 0) return null;
        return <TripleRowBanners banners={tripleRowBanners} />;

      case "SERVICE_STRIP":
        return (
          <section className="service-strip" aria-label="Layanan unggulan Baby Shop by Netti">
            <div className="service-item">
              <StoreIconTile>
                <Lightning size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong style={{ fontSize: "0.9rem" }}>Kirim Instan &amp; Reguler</strong>
                <p className="footer-muted">Bisa GoSend atau Grab instan, atau reguler JNE, J&amp;T &amp; SPX.</p>
              </div>
            </div>

            <div className="service-item">
              <StoreIconTile>
                <Storefront size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong style={{ fontSize: "0.9rem" }}>Ambil di Toko Gratis</strong>
                <p className="footer-muted">Pesan dari rumah, lalu ambil langsung di toko kami tanpa ongkir.</p>
              </div>
            </div>

            <div className="service-item">
              <StoreIconTile>
                <CheckCircle size={26} weight="duotone" color="#F74D8B" />
              </StoreIconTile>
              <div>
                <strong style={{ fontSize: "0.9rem" }}>100% Original &amp; Ready</strong>
                <p className="footer-muted">Semua produk ori dan langsung dikirim dari toko Baby Shop by Netti.</p>
              </div>
            </div>
          </section>
        );

      case "FLASH_SALE":
        if (!flashSaleStrip) return null;
        return <FlashSaleStripBanner banner={flashSaleStrip} />;

      case "CATEGORIES":
        if (!catalog || catalog.categories.length === 0) return null;
        return (
          <section className="section-inner">
            <div className="section-header">
              <h2 className="section-title">{sec.title || "Kategori Kebutuhan Bayi"}</h2>
              <Link href="/katalog" className="section-link">
                <span>Semua kategori</span>
                <ArrowRight size={18} weight="bold" />
              </Link>
            </div>
            <div className="category-grid">
              {catalog.categories.map((cat) => (
                <Link
                  key={cat}
                  href={`/katalog?category=${encodeURIComponent(cat)}`}
                  className="category-card"
                >
                  <StoreIconTile>
                    {cat.toLowerCase().includes("paket") ? (
                      <Gift size={26} weight="duotone" color="#F74D8B" />
                    ) : cat.toLowerCase().includes("skincare") ? (
                      <Sparkle size={26} weight="duotone" color="#F74D8B" />
                    ) : (
                      <Baby size={26} weight="duotone" color="#F74D8B" />
                    )}
                  </StoreIconTile>
                  <span>{cat}</span>
                </Link>
              ))}
            </div>
          </section>
        );

      case "BRANDS":
        if (!catalog || catalog.brands.length === 0) return null;
        return (
          <section className="section-inner">
            <div className="section-header">
              <h2 className="section-title">{sec.title || "Etalase Brand Resmi"}</h2>
              <Link href="/brand" className="section-link">
                <span>Semua brand</span>
                <ArrowRight size={18} weight="bold" />
              </Link>
            </div>
            <div className="brand-grid">
              {catalog.brands.slice(0, 12).map((brand) => (
                <BrandCard
                  key={brand.name}
                  brand={brand}
                  fallbackImageUrl={brandThumbMap.get(brand.name.trim().toLowerCase()) ?? null}
                />
              ))}
            </div>
          </section>
        );

      case "EDITORIAL_SPOTLIGHT": {
        const spotItems = filterProductsForSection(sec, regularProducts, bundleProducts, allItems);
        if (spotItems.length === 0) return null;
        return (
          <EditorialSpotlightSection
            title={sec.title || "Kado & Bundle Bunda"}
            subtitle={sec.subtitle}
            badge={sec.badge}
            ctaLabel={sec.ctaLabel}
            ctaUrl={sec.ctaUrl}
            products={spotItems}
          />
        );
      }

      case "PRODUCT_SHELF": {
        const shelfItems = filterProductsForSection(sec, regularProducts, bundleProducts, allItems);
        const safeHref = sanitizeClientHref(sec.ctaUrl || "/katalog", {
          allowRelative: true,
          fallback: "/katalog",
        });
        return (
          <section className="section-inner">
            <div className="section-header">
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <h2 className="section-title">{sec.title || "Produk Pilihan Bunda"}</h2>
                  {sec.badge && <span className="section-new-badge">{sec.badge}</span>}
                </div>
                {sec.subtitle && <p className="footer-muted">{sec.subtitle}</p>}
              </div>
              <Link href={safeHref} className="section-link">
                <span>{sec.ctaLabel || `Lihat semua (${shelfItems.length})`}</span>
                <ArrowRight size={18} weight="bold" />
              </Link>
            </div>

            {catalog && shelfItems.length > 0 ? (
              <div className="product-shelf">
                {shelfItems.slice(0, HOME_SHELF_LIMIT).map((product) => (
                  <ProductCard key={`${sec.id}-${product.code}`} product={product} />
                ))}
              </div>
            ) : (
              <div className="notice-box">
                <Storefront size={36} weight="duotone" color="#F74D8B" />
                <h3>
                  {connectorMessage
                    ? "Katalog Sedang Disiapkan"
                    : "Belum Ada Produk yang Ditayangkan"}
                </h3>
                <p>
                  {connectorMessage ||
                    "Sebentar ya Bunda, koleksi perlengkapan bayi kami sedang diperbarui."}
                </p>
              </div>
            )}
          </section>
        );
      }

      case "CATEGORY_SHOWCASE":
        if (!catalog || regularProducts.length === 0) return null;
        return (
          <HomeCategoryShowcase
            products={regularProducts}
            categories={catalog.categories}
            totalCount={catalog.items.length}
            excludeCodes={excludedShowcaseCodes}
          />
        );

      case "ACCOUNT_MEMBER":
        return (
          <section className="account-vs-member-grid" aria-label="Daftar akun gratis dan langganan member bulanan">
            <div className="panel conversion-card">
              <span className="conversion-eyebrow">Akun gratis · 10 detik</span>
              <h2 className="conversion-title">Daftar Akun Gratis &amp; Simpan Wishlist</h2>
              <p className="footer-muted">
                Simpan wishlist, lacak pesanan otomatis lewat WhatsApp, dan cek promo resmi yang tersedia di
                halaman Checkout.
              </p>
              <div className="conversion-actions">
                <Link href="/daftar" className="btn btn-cta">
                  <span>Daftar akun gratis</span>
                  <ArrowRight size={16} weight="bold" />
                </Link>
              </div>
            </div>

            <div className="panel conversion-card is-member">
              <span className="conversion-eyebrow">Langganan bulanan · Netti Club</span>
              <h2 className="conversion-title">Member Bulanan Eksklusif Toko &amp; Online</h2>
              <p className="footer-muted">
                Buka harga khusus member, promo periode khusus, dan poin belanja yang berlaku di kasir
                toko fisik maupun website netti.id.
              </p>
              <div className="conversion-actions">
                <Link href="/member" className="btn btn-outline">
                  <span>Pelajari Member Bulanan</span>
                  <ArrowRight size={16} weight="bold" />
                </Link>
              </div>
            </div>
          </section>
        );

      case "COMMUNITY_REFERRAL":
        return bottomCommunity ? (
          <BottomCommunityBanner
            banner={bottomCommunity}
            referralProgram={catalog?.referralProgram}
          />
        ) : (
          <ReferralBanner program={catalog?.referralProgram} />
        );

      default:
        return null;
    }
  }

  // Avoid rendering the same products in the shelf, spotlight, and showcase.
  const excludedShowcaseCodes = Array.from(
    new Set(
      activeSections.flatMap((sec) => {
        if (sec.type === "PRODUCT_SHELF") {
          return filterProductsForSection(sec, regularProducts, bundleProducts, allItems)
            .slice(0, HOME_SHELF_LIMIT)
            .map((p) => p.code);
        }
        if (sec.type === "EDITORIAL_SPOTLIGHT") {
          return filterProductsForSection(sec, regularProducts, bundleProducts, allItems)
            .slice(0, HOME_SPOTLIGHT_LIMIT)
            .map((p) => p.code);
        }
        return [];
      }),
    ),
  );

  return (
    <div className="home-sections-root content-fade-in">
      {/* Live Shopping Banner (tampil otomatis hanya saat Owner mengaktifkan Live di Netti BOS) */}
      {catalog?.liveStream?.isLive && (
        <div className="container">
          <LiveShoppingBanner live={catalog.liveStream} />
        </div>
      )}

      {/* Modular Sections — Desktop memakai gradasi lembut per section; HP tetap polos bersih */}
      {activeSections.map((sec) => {
        const content = renderSectionBody(sec);
        if (!content) return null;
        return (
          <div
            key={sec.id}
            className="home-section-band"
            data-bg-theme={sec.bgTheme}
            data-section-type={sec.type}
          >
            <div className="container">{content}</div>
          </div>
        );
      })}

      {/* Floating Right Tab ("Hemat di sini!") + Welcome Pop-up 1x (diatur dari Website Studio terisolasi) */}
      <FloatingPromoWidgets config={studioConfig.popupConfig} />
    </div>
  );
}
