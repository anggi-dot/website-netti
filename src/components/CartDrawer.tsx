"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";
import { useCart } from "./CartContext";
import { AnimatedEmptyState } from "./AnimatedEmptyState";
import { formatIdr, formatWeight } from "@/lib/format";
import type { CartItem } from "@/lib/types";

const SwipeableCartItem = React.memo(function SwipeableCartItem({
  item,
  onUpdateQty,
  onRemove,
}: {
  item: CartItem;
  onUpdateQty: (skuCode: string, qty: number) => void;
  onRemove: (skuCode: string) => void;
}) {
  function handleDragEnd(_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.x <= -68) {
      onRemove(item.skuCode);
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -90, transition: { duration: 0.16 } }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="swipe-cart-row"
    >
      <div className="swipe-cart-delete-bg" aria-hidden="true">
        <StoreIcons.Trash size={18} weight="bold" />
        <span>Hapus</span>
      </div>

      <motion.div
        className="swipe-cart-foreground"
        drag="x"
        dragConstraints={{ left: -96, right: 0 }}
        dragElastic={0.08}
        dragSnapToOrigin
        onDragEnd={handleDragEnd}
      >
        <div className="swipe-cart-thumb">
          {item.thumbnailUrl ? (
            <img
              src={item.thumbnailUrl}
              alt={item.name}
              width={64}
              height={64}
              loading="lazy"
              decoding="async"
              sizes="64px"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <StoreIcons.Package size={24} weight="duotone" color="#F74D8B" />
            </div>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="product-brand">{item.brand}</div>
          <div style={{ fontSize: "0.84rem", fontWeight: 700, lineHeight: 1.3 }}>
            {item.name}
          </div>
          <div
            style={{
              fontSize: "0.86rem",
              fontWeight: 800,
              marginTop: 4,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatIdr(item.price)}
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 8,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                border: "1px solid var(--netti-border)",
                borderRadius: 999,
                padding: "2px 4px",
              }}
            >
              <button
                type="button"
                onClick={() => onUpdateQty(item.skuCode, item.qty - 1)}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  minWidth: 44,
                  minHeight: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Kurangi"
              >
                <StoreIcons.Minus size={14} weight="bold" />
              </button>
              <span
                className="cart-qty-value"
                style={{
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  minWidth: 18,
                  textAlign: "center",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {item.qty}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(item.skuCode, item.qty + 1)}
                disabled={item.maxQty > 0 && item.qty >= item.maxQty}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  minWidth: 44,
                  minHeight: 44,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                aria-label="Tambah"
              >
                <StoreIcons.Plus size={14} weight="bold" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => onRemove(item.skuCode)}
              style={{
                border: "none",
                background: "transparent",
                color: "var(--netti-text-muted)",
                cursor: "pointer",
                padding: 4,
                minWidth: 44,
                minHeight: 44,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
              aria-label={`Hapus ${item.name}`}
            >
              <StoreIcons.Trash size={16} />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
});

export function CartDrawer() {
  const {
    items,
    totalItems,
    subtotal,
    totalWeightGrams,
    drawerOpen,
    closeDrawer,
    updateQty,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Keranjang belanja"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <motion.div
            className="drawer-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
          >
            <div className="drawer-header">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <StoreIcons.Cart size={22} weight="duotone" color="var(--netti-primary)" />
                <strong style={{ fontSize: "1rem" }}>Keranjang ({totalItems})</strong>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Tutup keranjang"
                style={{
                  border: "none",
                  background: "var(--netti-primary-subtle)",
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <StoreIcons.Close size={18} weight="bold" />
              </button>
            </div>

            <div className="drawer-body">
              <AnimatePresence mode="wait">
                {items.length === 0 ? (
                  <AnimatedEmptyState
                    key="empty-cart"
                    icon="cart"
                    title="Keranjang masih kosong"
                    description="Pilih skincare, perlengkapan mandi, atau paket bundle bayi resmi dari katalog kami."
                    actionLabel="Mulai Belanja"
                    actionHref="/katalog"
                    onAction={closeDrawer}
                  />
                ) : (
                  <motion.div
                    key="filled-cart"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="swipe-cart-hint">
                      <span>Daftar Produk</span>
                      <span>Geser kiri pada item untuk hapus</span>
                    </div>
                    <div style={{ display: "grid", gap: 12 }}>
                      <AnimatePresence initial={false}>
                        {items.map((item) => (
                          <SwipeableCartItem
                            key={item.skuCode}
                            item={item}
                            onUpdateQty={updateQty}
                            onRemove={removeItem}
                          />
                        ))}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {items.length > 0 && (
              <div className="drawer-footer">
                <div className="summary-row" style={{ marginBottom: 4 }}>
                  <span className="summary-label">Total berat</span>
                  <span className="summary-amount" style={{ fontWeight: 600 }}>
                    {formatWeight(totalWeightGrams)}
                  </span>
                </div>
                <div className="summary-row is-total" style={{ marginBottom: 12, paddingTop: 6 }}>
                  <span className="summary-label">Subtotal</span>
                  <span className="summary-amount">{formatIdr(subtotal)}</span>
                </div>
                <div style={{ display: "grid", gap: 8 }}>
                  <Link
                    href="/checkout"
                    onClick={closeDrawer}
                    className="btn btn-cta"
                    style={{ width: "100%" }}
                  >
                    <span>Lanjut ke checkout</span>
                    <StoreIcons.ArrowRight size={18} weight="bold" />
                  </Link>
                  <Link
                    href="/keranjang"
                    onClick={closeDrawer}
                    className="btn btn-outline"
                    style={{ width: "100%", padding: "8px 16px", fontSize: "0.84rem" }}
                  >
                    Lihat halaman keranjang
                  </Link>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
