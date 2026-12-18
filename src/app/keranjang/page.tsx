"use client";

import Link from "next/link";
import { AnimatedEmptyState } from "@/components/AnimatedEmptyState";
import { ArrowRight, Minus, Plus, Trash } from "@/components/icons/StoreIcons";
import { useCart } from "@/components/CartContext";
import { formatIdr, formatWeight } from "@/lib/format";

export default function KeranjangPage() {
  const { items, subtotal, totalWeightGrams, updateQty, removeItem } = useCart();

  return (
    <div className="container" style={{ marginTop: 20 }}>
      <h1 className="section-title" style={{ fontSize: "1.45rem", marginBottom: 16 }}>
        Keranjang Belanja
      </h1>

      {items.length === 0 ? (
        <AnimatedEmptyState
          icon="cart"
          title="Keranjang belanja masih kosong"
          description="Jelajahi perlengkapan bayi dan anak dengan stok real-time dari toko resmi Baby Shop by Netti."
          actionLabel="Mulai belanja di katalog"
          actionHref="/katalog"
        />
      ) : (
        <div className="two-col">
          <div style={{ display: "grid", gap: 12 }}>
            {items.map((item) => (
              <div
                key={item.skuCode}
                className="panel"
                style={{
                  display: "flex",
                  gap: 14,
                  alignItems: "center",
                  padding: 14,
                }}
              >
                <div
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 12,
                    overflow: "hidden",
                    background: "var(--netti-primary-subtle)",
                    flexShrink: 0,
                  }}
                >
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.name}
                      width={76}
                      height={76}
                      loading="lazy"
                      decoding="async"
                      sizes="76px"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : null}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="product-brand">{item.brand}</div>
                  <Link
                    href={`/produk/${encodeURIComponent(item.productCode)}`}
                    style={{ fontWeight: 700, fontSize: "0.95rem" }}
                  >
                    {item.name}
                  </Link>
                  <div style={{ fontSize: "0.82rem", color: "var(--netti-text-muted)" }}>
                    Varian: {item.variantLabel} · {formatWeight(item.weightGrams)}
                  </div>
                  <div
                    style={{
                      marginTop: 6,
                      fontWeight: 800,
                      color: "var(--netti-cta)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {formatIdr(item.price)}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      border: "1px solid var(--netti-border)",
                      borderRadius: 999,
                      padding: 2,
                      gap: 6,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => updateQty(item.skuCode, item.qty - 1)}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        border: "none",
                        background: "var(--netti-primary-subtle)",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      aria-label="Kurangi"
                    >
                      <Minus size={13} weight="bold" />
                    </button>
                    <span className="cart-qty-value" style={{ minWidth: 24, textAlign: "center", fontWeight: 700 }}>
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.skuCode, item.qty + 1)}
                      disabled={item.maxQty > 0 && item.qty >= item.maxQty}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        border: "none",
                        background: "var(--netti-primary-subtle)",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      aria-label="Tambah"
                    >
                      <Plus size={13} weight="bold" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.skuCode)}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "var(--netti-text-muted)",
                      fontSize: "0.78rem",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      minHeight: 44,
                      minWidth: 44,
                      padding: "8px 4px",
                    }}
                  >
                    <Trash size={14} />
                    <span>Hapus</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="panel">
            <h2 style={{ margin: "0 0 14px", fontSize: "1.1rem", lineHeight: 1.2 }}>
              Ringkasan belanja
            </h2>
            <div style={{ display: "grid", gap: 8 }}>
              <div className="summary-row">
                <span className="summary-label">Total berat</span>
                <span className="summary-amount" style={{ fontWeight: 600 }}>
                  {formatWeight(totalWeightGrams)}
                </span>
              </div>
              <div className="summary-row is-total">
                <span className="summary-label">Subtotal produk</span>
                <span className="summary-amount">{formatIdr(subtotal)}</span>
              </div>
            </div>
            <p className="footer-muted" style={{ marginTop: 10 }}>
              Ongkos kirim dan kode voucher kanal WEBSITE dihitung secara transparan pada tahap checkout.
            </p>
            <div style={{ marginTop: 18 }}>
              <Link href="/checkout" className="btn btn-cta" style={{ width: "100%" }}>
                <span>Lanjut ke checkout</span>
                <ArrowRight size={18} weight="bold" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
