"use client";

import React from "react";
import Link from "next/link";
import { AnimatedEmptyState } from "@/components/AnimatedEmptyState";
import { ProductCard } from "@/components/ProductCard";
import { useWishlist } from "@/components/WishlistContext";
import { ArrowRight, Heart } from "@/components/icons/StoreIcons";

export default function WishlistPage() {
  const { items, clearAll } = useWishlist();

  return (
    <div className="container content-fade-in" style={{ marginTop: 20 }}>
      <div className="section-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="section-title" style={{ fontSize: "1.4rem", display: "flex", alignItems: "center", gap: 8 }}>
            <Heart size={22} weight="fill" color="var(--netti-primary)" aria-hidden="true" />
            <span>Wishlist Bunda ({items.length})</span>
          </h1>
          <p className="footer-muted">
            Produk favorit yang Bunda simpan di perangkat ini, siap dipesan kapan saja.
          </p>
        </div>

        {items.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={clearAll} className="btn btn-outline" style={{ padding: "7px 14px", fontSize: "0.82rem" }}>
              Kosongkan
            </button>
            <Link href="/katalog" className="btn btn-cta" style={{ padding: "7px 14px", fontSize: "0.82rem" }}>
              <span>Lihat Katalog</span>
              <ArrowRight size={15} weight="bold" />
            </Link>
          </div>
        )}
      </div>

      {/* Ajakan Daftar Akun Ringan saat Membuka Wishlist */}
      <div className="wishlist-register-nudge">
        <span>
          Daftar akun gratis 10 detik pakai No. WhatsApp agar pesanan lebih cepat dilacak &amp; menerima
          info promo resmi dari Baby Shop by Netti.
        </span>
        <Link href="/daftar" className="legal-inline-link" style={{ whiteSpace: "nowrap" }}>
          Daftar akun →
        </Link>
      </div>

      {items.length === 0 ? (
        <AnimatedEmptyState
          icon="cart"
          title="Wishlist Masih Kosong"
          description="Tekan ikon hati pada kartu produk untuk menyimpan skincare, perlengkapan mandi, atau paket bundle incaran Anda."
          actionLabel="Jelajahi Katalog"
          actionHref="/katalog"
        />
      ) : (
        <div className="product-grid">
          {items.map((product) => (
            <ProductCard key={product.code} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
