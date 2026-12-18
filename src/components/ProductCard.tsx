"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";
import { useCart } from "./CartContext";
import { useWishlist } from "./WishlistContext";
import { formatIdr, getStockBadge } from "@/lib/format";
import type { StorefrontProductSummary } from "@/lib/types";

export const ProductCard = React.memo(function ProductCard({
  product,
  priorityImage = false,
}: {
  product: StorefrontProductSummary;
  priorityImage?: boolean;
}) {
  const { addItem } = useCart();
  const { isSaved, toggleItem } = useWishlist();
  const [imgFailed, setImgFailed] = useState(false);

  const saved = isSaved(product.code);
  const stock = getStockBadge(product.stockStatus, product.availableQty);
  const isOutOfStock =
    product.stockStatus === "OUT_OF_STOCK" || product.availableQty <= 0;

  function handleToggleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    toggleItem(product);
  }

  function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addItem(
      {
        productCode: product.code,
        skuCode: product.code,
        name: product.name,
        variantLabel: "Standar",
        brand: product.brand,
        price: product.price,
        weightGrams: product.weightGrams,
        qty: 1,
        maxQty: product.availableQty,
        thumbnailUrl: imgFailed ? null : product.thumbnailUrl,
      },
      true,
    );
  }

  return (
    <article className="product-card">
      <Link
        href={`/produk/${encodeURIComponent(product.code)}`}
        style={{ display: "flex", flexDirection: "column", flex: 1 }}
      >
        <div className="product-thumb-wrap">
          {product.isBundle ? (
            <span className="product-corner-badge bundle">Paket hemat</span>
          ) : product.stockStatus === "LIMITED" ? (
            <span className="product-corner-badge limited">Stok terbatas</span>
          ) : null}

          <motion.button
            type="button"
            onClick={handleToggleWishlist}
            whileTap={{ scale: 0.9 }}
            transition={{ duration: 0.12 }}
            className={`product-wishlist-btn ${saved ? "is-saved" : ""}`}
            aria-label={saved ? `Hapus ${product.name} dari wishlist` : `Simpan ${product.name} ke wishlist`}
            aria-pressed={saved}
          >
            <StoreIcons.Wishlist size={17} weight={saved ? "fill" : "regular"} />
          </motion.button>

          {product.thumbnailUrl && !imgFailed ? (
            <img
              src={product.thumbnailUrl}
              alt={product.name}
              width={400}
              height={400}
              className="product-thumb"
              sizes="(max-width: 767px) 50vw, (max-width: 1023px) 33vw, 300px"
              loading={priorityImage ? "eager" : "lazy"}
              fetchPriority={priorityImage ? "high" : undefined}
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div style={{ color: "var(--netti-primary-soft)", textAlign: "center", fontSize: "0.78rem" }}>
              <StoreIcons.Package size={36} weight="duotone" />
            </div>
          )}
        </div>

        <div className="product-body">
          <span className="product-brand">{product.brand || "Baby Shop by Netti"}</span>
          <h3 className="product-name">{product.name}</h3>
          <div className="product-price">{formatIdr(product.price)}</div>
          {(isOutOfStock || product.stockStatus === "LIMITED") && (
            <span className={`stock-badge ${stock.tone}`}>{stock.label}</span>
          )}
        </div>
      </Link>

      <motion.button
        type="button"
        onClick={handleQuickAdd}
        disabled={isOutOfStock}
        className="product-add-btn"
        whileTap={isOutOfStock ? undefined : { scale: 0.97 }}
        transition={{ duration: 0.12 }}
      >
        <StoreIcons.Plus size={18} weight="bold" />
        <span>{isOutOfStock ? "Stok habis" : "Keranjang"}</span>
      </motion.button>
    </article>
  );
});
