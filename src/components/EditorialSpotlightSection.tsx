import React from "react";
import Link from "next/link";
import { ArrowRight, Gift } from "./icons/StoreIcons";
import { ProductCard } from "./ProductCard";
import { sanitizeClientHref } from "@/lib/url-safe";
import type { StorefrontProductSummary } from "@/lib/types";

export function EditorialSpotlightSection({
  title,
  subtitle,
  badge,
  ctaLabel,
  ctaUrl,
  products,
}: {
  title: string;
  subtitle?: string;
  badge?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  products: StorefrontProductSummary[];
}) {
  if (products.length === 0) return null;
  const safeHref = sanitizeClientHref(ctaUrl || "/katalog?bundle=true", {
    allowRelative: true,
    fallback: "/katalog",
  });

  return (
    <section className="spotlight-editorial-grid" aria-label={title}>
      {/* Left Vertical Editorial Poster Card (inspired by Lilla "Gifting made easier") */}
      <div className="spotlight-poster-card">
        <div>
          <span className="spotlight-poster-badge">
            <Gift size={14} weight="fill" aria-hidden="true" />
            <span>{badge || "Pilihan kado"}</span>
          </span>
          <h2 className="spotlight-poster-title">{title}</h2>
          {subtitle && <p className="spotlight-poster-sub">{subtitle}</p>}
        </div>

        <div className="spotlight-poster-foot">
          <Link href={safeHref} className="btn spotlight-poster-cta">
            <span>{ctaLabel || "Lihat semua"}</span>
            <ArrowRight size={15} weight="bold" />
          </Link>
        </div>
      </div>

      {/* Right Curated Products Shelf */}
      <div className="spotlight-products-grid">
        {products.slice(0, 4).map((product) => (
          <ProductCard key={`spot-${product.code}`} product={product} />
        ))}
      </div>
    </section>
  );
}
