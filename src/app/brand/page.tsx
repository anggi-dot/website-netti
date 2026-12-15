import { Storefront } from "@phosphor-icons/react/dist/ssr";
import { BosConnectorError, fetchStorefrontCatalog } from "@/lib/bos-client";
import { BrandCard } from "@/components/BrandCard";
import type { StorefrontBrand } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function SemuaBrandPage() {
  let brands: StorefrontBrand[] = [];
  const brandThumbMap = new Map<string, string>();
  let errorMsg: string | null = null;

  try {
    const catalog = await fetchStorefrontCatalog();
    brands = catalog.brands;
    for (const item of catalog.items) {
      const key = (item.brand || "").trim().toLowerCase();
      if (key && item.thumbnailUrl && !brandThumbMap.has(key)) {
        brandThumbMap.set(key, item.thumbnailUrl);
      }
    }
  } catch (err) {
    errorMsg =
      err instanceof BosConnectorError
        ? err.message
        : "Daftar brand sedang disiapkan, silakan muat ulang sebentar lagi.";
  }

  const featuredBrands = brands.filter((b) => b.isFeatured);

  return (
    <div className="container" style={{ marginTop: 20 }}>
      <h1 className="section-title" style={{ fontSize: "1.45rem" }}>
        Semua Brand Pilihan
      </h1>
      <p className="footer-muted" style={{ marginBottom: 20 }}>
        Jelajahi koleksi brand perlengkapan bayi &amp; anak 100% original di Baby
        Shop by Netti.
      </p>

      {errorMsg ? (
        <div className="notice-box">
          <Storefront size={36} weight="duotone" color="var(--netti-primary)" />
          <h3>Daftar Brand Belum Tersedia</h3>
          <p>{errorMsg}</p>
        </div>
      ) : brands.length === 0 ? (
        <div className="notice-box">
          <Storefront size={36} weight="duotone" color="var(--netti-primary)" />
          <h3>Belum Ada Brand Aktif</h3>
          <p>Sebentar ya Bunda, daftar brand pilihan kami sedang diperbarui.</p>
        </div>
      ) : (
        <>
          {featuredBrands.length > 0 && (
            <section style={{ marginBottom: 28 }}>
              <h2 className="section-title" style={{ fontSize: "1.1rem", marginBottom: 12 }}>
                Brand Pilihan Bunda
              </h2>
              <div className="brand-grid">
                {featuredBrands.map((brand) => (
                  <BrandCard
                    key={`feat-${brand.name}`}
                    brand={brand}
                    fallbackImageUrl={brandThumbMap.get(brand.name.trim().toLowerCase()) ?? null}
                  />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="section-title" style={{ fontSize: "1.1rem", marginBottom: 12 }}>
              Semua Brand ({brands.length})
            </h2>
            <div className="brand-grid">
              {brands.map((brand) => (
                <BrandCard
                  key={brand.name}
                  brand={brand}
                  fallbackImageUrl={brandThumbMap.get(brand.name.trim().toLowerCase()) ?? null}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
