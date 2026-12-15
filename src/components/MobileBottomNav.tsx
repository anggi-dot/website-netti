"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { StoreIcons } from "./icons/StoreIcons";
import { useCart } from "./CartContext";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();

  const isHome = pathname === "/";
  const isCatalog = pathname.startsWith("/katalog") || pathname.startsWith("/brand");
  const isCart = pathname.startsWith("/keranjang") || pathname.startsWith("/checkout");
  const isTrack = pathname.startsWith("/lacak");

  return (
    <nav className="mobile-bottom-nav" aria-label="Navigasi bawah">
      <Link href="/" className={`mobile-nav-item ${isHome ? "active" : ""}`}>
        <StoreIcons.Home
          size={22}
          weight={isHome ? "fill" : "regular"}
          color={isHome ? "#F74D8B" : "#6B7280"}
        />
        <span>Beranda</span>
      </Link>

      <Link href="/katalog" className={`mobile-nav-item ${isCatalog ? "active" : ""}`}>
        <StoreIcons.Categories
          size={22}
          weight={isCatalog ? "fill" : "regular"}
          color={isCatalog ? "#F74D8B" : "#6B7280"}
        />
        <span>Kategori</span>
      </Link>

      <Link href="/keranjang" className={`mobile-nav-item ${isCart ? "active" : ""}`}>
        <span className="icon-badge-wrap">
          <StoreIcons.Cart
            size={22}
            weight={isCart ? "fill" : "regular"}
            color={isCart ? "#F74D8B" : "#6B7280"}
          />
          {totalItems > 0 && <span className="cart-icon-badge">{totalItems}</span>}
        </span>
        <span>Keranjang</span>
      </Link>

      <Link href="/lacak" className={`mobile-nav-item ${isTrack ? "active" : ""}`}>
        <StoreIcons.Track
          size={22}
          weight={isTrack ? "fill" : "regular"}
          color={isTrack ? "#F74D8B" : "#6B7280"}
        />
        <span>Lacak Pesanan</span>
      </Link>
    </nav>
  );
}
