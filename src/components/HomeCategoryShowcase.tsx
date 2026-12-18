"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "./icons/StoreIcons";
import { ProductCard } from "./ProductCard";
import type { StorefrontProductSummary } from "@/lib/types";

const HOME_SHOWCASE_LIMIT = 8;
export function HomeCategoryShowcase({
  products,
  categories,
  totalCount,
  excludeCodes = [],
}: {
  products: StorefrontProductSummary[];
  categories: string[];
  totalCount: number;
  excludeCodes?: string[];
}) {
  const [activeCategory, setActiveCategory] = useState<string>("ALL");

  const tabItems = useMemo(() => {
    const unique = Array.from(new Set(categories.filter(Boolean)));
    return ["ALL", ...unique];
  }, [categories]);

  const excludedCodes = useMemo(() => new Set(excludeCodes), [excludeCodes]);

  const visibleProducts = useMemo(() => {
    const filtered =
      activeCategory === "ALL"
        ? products
        : products.filter(
            (p) => p.category.toLowerCase() === activeCategory.toLowerCase(),
          );
    const fresh = filtered.filter((product) => !excludedCodes.has(product.code));
    const source = fresh.length >= 4 ? fresh : filtered;
    return source.slice(0, HOME_SHOWCASE_LIMIT);
  }, [products, activeCategory, excludedCodes]);

  return (
    <section className="section" aria-label="Katalog resmi berdasarkan kategori">
      <div className="section-header" style={{ flexWrap: "wrap" }}>
        <div>
          <h2 className="section-title">Semua Koleksi untuk Si Kecil</h2>
          <p className="footer-muted" style={{ fontSize: "0.8rem", marginTop: 2 }}>
            Pilih kategori yang Bunda butuhkan — semua produk 100% original dan siap kirim.
          </p>
        </div>
        <Link
          href={
            activeCategory === "ALL"
              ? "/katalog"
              : `/katalog?category=${encodeURIComponent(activeCategory)}`
          }
          className="section-link"
        >
          <span>Semua {totalCount} Produk</span>
          <ArrowRight size={18} weight="bold" />
        </Link>
      </div>

      {/* Category Filter Tabs dengan layoutId sliding indicator */}
      <div className="home-cat-tabs" role="tablist" aria-label="Filter kategori beranda">
        {tabItems.map((cat) => {
          const isSelected = activeCategory === cat;
          const label = cat === "ALL" ? "Semua Produk" : cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(cat)}
              className={`home-cat-tab ${isSelected ? "active" : ""}`}
            >
              {isSelected && (
                <motion.span
                  layoutId="homeCategoryTab"
                  className="home-cat-tab-bg"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                />
              )}
              <span className="home-cat-tab-label">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="product-grid content-fade-in" key={activeCategory}>
        {visibleProducts.map((product) => (
          <ProductCard key={`showcase-${product.code}`} product={product} />
        ))}
      </div>
    </section>
  );
}
