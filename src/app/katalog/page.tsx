import Link from "next/link";
import { Storefront } from "@phosphor-icons/react/dist/ssr";
import { BosConnectorError, fetchStorefrontCatalog } from "@/lib/bos-client";
import { AnimatedEmptyState } from "@/components/AnimatedEmptyState";
import { CatalogFilterShell } from "@/components/CatalogFilterShell";
import { ProductCard } from "@/components/ProductCard";
import type { StorefrontCatalogResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const DEFAULT_PAGE_SIZE = 12;

interface KatalogPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    brand?: string;
    inStockOnly?: string;
    bundle?: string;
    minPrice?: string;
    maxPrice?: string;
    page?: string;
  }>;
}

function buildPageHref(
  base: Record<string, string | undefined>,
  targetPage: number,
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(base)) {
    if (v) params.set(k, v);
  }
  if (targetPage > 1) params.set("page", String(targetPage));
  const qs = params.toString();
  return qs ? `/katalog?${qs}` : "/katalog";
}

export default async function KatalogPage({ searchParams }: KatalogPageProps) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const category = sp.category?.trim() || "";
  const brand = sp.brand?.trim() || "";
  const inStockOnly = sp.inStockOnly === "true";
  const bundleOnly = sp.bundle === "true";
  const minPrice = sp.minPrice ? Number(sp.minPrice) : undefined;
  const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;
  const requestedPage = Number(sp.page ?? "1");
  const rawPage = Number.isInteger(requestedPage) && requestedPage >= 1 ? requestedPage : 1;

  let catalog: StorefrontCatalogResponse | null = null;
  let errorMsg: string | null = null;

  try {
    // Active filters are forwarded to BOS; bos-client dedupes and caches each filter key for 15s.
    catalog = await fetchStorefrontCatalog({
      q: q || undefined,
      category: category || undefined,
      brand: brand || undefined,
      inStockOnly,
      bundleOnly,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    });
  } catch (err) {
    errorMsg =
      err instanceof BosConnectorError
        ? err.message
        : "Gagal terhubung ke katalog Netti BOS.";
  }

  const allItems = catalog?.items ?? [];
  const totalItems = allItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / DEFAULT_PAGE_SIZE));
  const currentPage = Math.min(rawPage, totalPages);
  const startIdx = (currentPage - 1) * DEFAULT_PAGE_SIZE;
  const pageItems = allItems.slice(startIdx, startIdx + DEFAULT_PAGE_SIZE);

  const filterParams = {
    q: q || undefined,
    category: category || undefined,
    brand: brand || undefined,
    inStockOnly: inStockOnly ? "true" : undefined,
    bundle: bundleOnly ? "true" : undefined,
    minPrice: sp.minPrice || undefined,
    maxPrice: sp.maxPrice || undefined,
  };

  return (
    <div className="container" style={{ marginTop: 18 }}>
      <div className="section-header" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="section-title" style={{ fontSize: "1.4rem" }}>
            {bundleOnly
              ? "Paket Bundle Hemat"
              : brand
                ? `Brand: ${brand}`
                : category
                  ? category
                  : "Katalog Produk"}
          </h1>
          <p className="footer-muted" style={{ fontVariantNumeric: "tabular-nums" }}>
            {catalog
              ? totalItems > 0
                ? `Menampilkan ${startIdx + 1}–${startIdx + pageItems.length} dari ${totalItems} produk original siap kirim`
                : "Belum ada produk yang cocok dengan filter Bunda"
              : "Koleksi perlengkapan bayi Baby Shop by Netti"}
          </p>
        </div>
      </div>

      <CatalogFilterShell
        categories={catalog?.categories ?? []}
        brands={catalog?.brands ?? []}
        totalCount={totalItems}
        values={{
          q,
          category,
          brand,
          minPrice: sp.minPrice ?? "",
          maxPrice: sp.maxPrice ?? "",
          inStockOnly,
          bundleOnly,
        }}
      >
        {errorMsg ? (
          <div className="notice-box">
            <Storefront size={36} weight="duotone" color="var(--netti-primary)" />
            <h3>Katalog Sedang Disiapkan</h3>
            <p>{errorMsg}</p>
          </div>
        ) : pageItems.length > 0 ? (
          <>
            <div className="product-grid content-fade-in">
              {pageItems.map((product, idx) => (
                <ProductCard
                  key={product.code}
                  product={product}
                  priorityImage={currentPage === 1 && idx < 4}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav className="catalog-pagination" aria-label="Navigasi halaman katalog">
                {currentPage > 1 ? (
                  <Link
                    href={buildPageHref(filterParams, currentPage - 1)}
                    className="btn btn-outline pagination-btn"
                  >
                    ← Sebelumnya
                  </Link>
                ) : (
                  <span className="btn btn-outline pagination-btn is-disabled" aria-disabled="true">
                    ← Sebelumnya
                  </span>
                )}

                <div className="pagination-pages">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
                    <Link
                      key={pg}
                      href={buildPageHref(filterParams, pg)}
                      className={`pagination-num ${pg === currentPage ? "active" : ""}`}
                      aria-current={pg === currentPage ? "page" : undefined}
                    >
                      {pg}
                    </Link>
                  ))}
                </div>

                {currentPage < totalPages ? (
                  <Link
                    href={buildPageHref(filterParams, currentPage + 1)}
                    className="btn btn-outline pagination-btn"
                  >
                    Berikutnya →
                  </Link>
                ) : (
                  <span className="btn btn-outline pagination-btn is-disabled" aria-disabled="true">
                    Berikutnya →
                  </span>
                )}
              </nav>
            )}
          </>
        ) : (
          <AnimatedEmptyState
            icon="search"
            title="Produk Tidak Ditemukan"
            description="Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh produk aktif di Baby Shop by Netti."
            actionLabel="Lihat Semua Produk"
            actionHref="/katalog"
          />
        )}
      </CatalogFilterShell>
    </div>
  );
}
