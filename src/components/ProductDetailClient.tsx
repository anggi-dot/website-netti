"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle, Package, ShoppingBag, StoreIcons } from "./icons/StoreIcons";
import { QuantityStepper } from "./QuantityStepper";
import { useCart } from "./CartContext";
import { formatIdr, formatWeight, getStockBadge } from "@/lib/format";
import type { StorefrontProductDetail, StorefrontVariant } from "@/lib/types";

export function ProductDetailClient({ product }: { product: StorefrontProductDetail }) {
  const router = useRouter();
  const { addItem } = useCart();

  const variants = useMemo<StorefrontVariant[]>(() => {
    if (product.variants.length > 0) return product.variants;
    return [
      {
        skuCode: product.code,
        label: "Standar",
        price: product.price,
        weightGrams: product.weightGrams,
        availableQty: product.availableQty,
        stockStatus: product.stockStatus,
      },
    ];
  }, [product]);

  const [selectedSku, setSelectedSku] = useState(variants[0]?.skuCode ?? product.code);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [mobileSheetMode, setMobileSheetMode] = useState<null | "cart" | "buy">(null);

  const selectedVariant =
    variants.find((v) => v.skuCode === selectedSku) ?? variants[0];

  const stock = getStockBadge(selectedVariant.stockStatus, selectedVariant.availableQty);
  const isOutOfStock =
    selectedVariant.stockStatus === "OUT_OF_STOCK" || selectedVariant.availableQty <= 0;

  const images =
    product.images.length > 0
      ? product.images
      : product.thumbnailUrl
        ? [{ url: product.thumbnailUrl, alt: product.name }]
        : [];

  const activeImage = images[activeImageIdx] ?? null;

  function handleAddToCart(redirectToCheckout: boolean) {
    if (isOutOfStock) return;
    addItem(
      {
        productCode: product.code,
        skuCode: selectedVariant.skuCode,
        name: product.name,
        variantLabel: selectedVariant.label,
        brand: product.brand,
        price: selectedVariant.price,
        weightGrams: selectedVariant.weightGrams,
        qty,
        maxQty: selectedVariant.availableQty,
        thumbnailUrl: activeImage?.url ?? product.thumbnailUrl,
      },
      !redirectToCheckout,
    );
    if (redirectToCheckout) {
      router.push("/checkout");
    } else {
      setAddedNotice(true);
      setTimeout(() => setAddedNotice(false), 2500);
    }
  }

  return (
    <>
      <div className="two-col" style={{ paddingBottom: 64 }}>
        {/* Galeri Multi-Foto 1:1 */}
        <div className="panel" style={{ padding: 14 }}>
          <div
            className="product-thumb-wrap"
            style={{ borderRadius: 16, marginBottom: images.length > 1 ? 12 : 0 }}
          >
            {product.isBundle && (
              <span className="product-corner-badge bundle">Paket Bundle</span>
            )}
            {activeImage ? (
              <img
                src={activeImage.url}
                srcSet={
                  activeImage.thumbUrl
                    ? `${activeImage.thumbUrl} 400w, ${activeImage.url} 1080w`
                    : undefined
                }
                sizes="(max-width: 768px) 100vw, 560px"
                width={1080}
                height={1080}
                alt={activeImage.alt || product.name}
                loading="eager"
                fetchPriority="high"
                className="product-thumb"
                decoding="async"
              />
            ) : (
              <div style={{ color: "var(--netti-primary-soft)" }}>
                <Package size={48} weight="duotone" />
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: 10,
                    overflow: "hidden",
                    padding: 0,
                    border:
                      idx === activeImageIdx
                        ? "2px solid var(--netti-primary)"
                        : "1px solid var(--netti-border)",
                    cursor: "pointer",
                    flexShrink: 0,
                    background: "var(--netti-primary-subtle)",
                  }}
                  aria-label={`Lihat foto ${idx + 1}`}
                >
                  <img
                    src={img.thumbUrl || img.url}
                    alt={img.alt}
                    width={68}
                    height={68}
                    loading="lazy"
                    decoding="async"
                    sizes="68px"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Aksi Pembelian */}
        <div className="panel">
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="product-brand">{product.brand || "Baby Shop by Netti"}</span>
            {product.category && (
              <span className="chip" style={{ padding: "3px 10px", fontSize: "0.75rem" }}>
                {product.category}
              </span>
            )}
          </div>

          <h1 style={{ margin: "10px 0 8px", fontSize: "1.4rem", lineHeight: 1.25 }}>
            {product.name}
          </h1>

          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: "1.5rem", fontWeight: 800, color: "#1F2937" }}>
              {formatIdr(selectedVariant.price)}
            </span>
            <span className={`stock-badge ${stock.tone}`}>{stock.label}</span>
          </div>

          <p style={{ margin: "10px 0 0", fontSize: "0.84rem", color: "var(--netti-text-muted)" }}>
            SKU: <strong>{selectedVariant.skuCode}</strong> · Berat:{" "}
            <strong>{formatWeight(selectedVariant.weightGrams)}</strong>
          </p>

          {variants.length > 1 && (
            <div style={{ marginTop: 18 }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, marginBottom: 8 }}>
                Pilih Varian / Ukuran
              </div>
              <div className="chip-row">
                {variants.map((v) => {
                  const disabled = v.stockStatus === "OUT_OF_STOCK" || v.availableQty <= 0;
                  return (
                    <button
                      key={v.skuCode}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setSelectedSku(v.skuCode);
                        setQty(1);
                      }}
                      className={`chip ${v.skuCode === selectedVariant.skuCode ? "active" : ""}`}
                      style={{ cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: "0.86rem", fontWeight: 700 }}>Jumlah</span>
            <QuantityStepper
              value={qty}
              min={1}
              max={selectedVariant.availableQty}
              disabled={isOutOfStock}
              onChange={setQty}
            />
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => handleAddToCart(false)}
              className="btn btn-outline"
              style={{ flex: 1, minWidth: 150 }}
            >
              <ShoppingBag size={18} weight="bold" />
              <span>+ Keranjang</span>
            </button>
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => handleAddToCart(true)}
              className="btn btn-cta"
              style={{ flex: 1, minWidth: 150 }}
            >
              <span>Beli Sekarang</span>
            </button>
          </div>

          {addedNotice && (
            <div className="alert-ok" style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
              <CheckCircle size={18} weight="fill" />
              <span>Produk ditambahkan ke keranjang belanja.</span>
            </div>
          )}

          {product.bundleComponents && product.bundleComponents.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--netti-border)" }}>
              <strong style={{ fontSize: "0.92rem" }}>Isi Paket Bundle</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: "var(--netti-text-muted)", fontSize: "0.88rem" }}>
                {product.bundleComponents.map((comp) => (
                  <li key={comp.skuCode}>
                    {comp.qty}x {comp.name} ({comp.skuCode})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {product.description && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid var(--netti-border)" }}>
              <strong style={{ fontSize: "0.92rem" }}>Informasi Produk</strong>
              <p
                style={{
                  margin: "8px 0 0",
                  color: "var(--netti-text-muted)",
                  whiteSpace: "pre-line",
                  fontSize: "0.9rem",
                }}
              >
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Bottom CTA untuk Mobile — membuka Bottom-Sheet Varian & Jumlah */}
      <div className="sticky-mobile-cta">
        <motion.button
          type="button"
          disabled={isOutOfStock}
          onClick={() => setMobileSheetMode("cart")}
          className="btn btn-outline"
          style={{ flex: 1, padding: "10px 12px", fontSize: "0.86rem" }}
          whileTap={isOutOfStock ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
        >
          <ShoppingBag size={18} weight="bold" />
          <span>+ Keranjang</span>
        </motion.button>
        <motion.button
          type="button"
          disabled={isOutOfStock}
          onClick={() => setMobileSheetMode("buy")}
          className="btn btn-cta"
          style={{ flex: 1, padding: "10px 12px", fontSize: "0.86rem" }}
          whileTap={isOutOfStock ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
        >
          <span>Beli Sekarang</span>
        </motion.button>
      </div>

      {/* Mobile Bottom-Sheet Varian & Jumlah (150ms ease-out) */}
      <AnimatePresence>
        {mobileSheetMode && (
          <motion.div
            className="mobile-sheet-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Pilih varian dan jumlah"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileSheetMode(null);
            }}
          >
            <motion.div
              className="mobile-sheet-panel"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mobile-sheet-handle" aria-hidden="true" />
              <div className="mobile-sheet-head">
                <div style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                  {activeImage ? (
                    <img
                      src={activeImage.thumbUrl || activeImage.url}
                      alt={product.name}
                      width={64}
                      height={64}
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 12,
                        objectFit: "contain",
                        border: "1px solid var(--netti-border)",
                        background: "#fff",
                        flexShrink: 0,
                      }}
                    />
                  ) : null}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "var(--netti-cta)" }}>
                      {formatIdr(selectedVariant.price)}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--netti-text-muted)" }}>
                      {stock.label} · {formatWeight(selectedVariant.weightGrams)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSheetMode(null)}
                  aria-label="Tutup pilihan varian"
                  className="mobile-sheet-close"
                >
                  <StoreIcons.Close size={18} weight="bold" />
                </button>
              </div>

              {variants.length > 1 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontSize: "0.84rem", fontWeight: 700, marginBottom: 8 }}>Pilih Varian</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {variants.map((v) => {
                      const active = v.skuCode === selectedVariant.skuCode;
                      const vOut = v.stockStatus === "OUT_OF_STOCK" || v.availableQty <= 0;
                      return (
                        <button
                          key={v.skuCode}
                          type="button"
                          disabled={vOut}
                          onClick={() => {
                            setSelectedSku(v.skuCode);
                            setQty(1);
                          }}
                          className={`variant-chip ${active ? "active" : ""}`}
                          style={{ opacity: vOut ? 0.5 : 1 }}
                        >
                          {v.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span style={{ fontSize: "0.88rem", fontWeight: 700 }}>Jumlah</span>
                <QuantityStepper
                  value={qty}
                  min={1}
                  max={selectedVariant.availableQty}
                  disabled={isOutOfStock}
                  onChange={setQty}
                />
              </div>

              <motion.button
                type="button"
                disabled={isOutOfStock}
                className="btn btn-cta"
                style={{ width: "100%", marginTop: 18, minHeight: 46 }}
                whileTap={isOutOfStock ? undefined : { scale: 0.98 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                onClick={() => {
                  const goCheckout = mobileSheetMode === "buy";
                  setMobileSheetMode(null);
                  handleAddToCart(goCheckout);
                }}
              >
                <ShoppingBag size={18} weight="bold" />
                <span>
                  {mobileSheetMode === "buy"
                    ? `Lanjut Checkout · ${formatIdr(selectedVariant.price * qty)}`
                    : `Tambah ke Keranjang · ${formatIdr(selectedVariant.price * qty)}`}
                </span>
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
