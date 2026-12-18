"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";
import { useCart } from "./CartContext";
import { useWishlist } from "./WishlistContext";
import { formatIdr } from "@/lib/format";
import { getBusinessIdentity } from "@/lib/legal-config";
import type { StorefrontProductSummary } from "@/lib/types";

const SEARCH_CACHE = new Map<string, StorefrontProductSummary[]>();
const PROFILE_STORAGE_KEY = "netti_customer_profile_v1";

interface CustomerProfile {
  name: string | null;
  avatarUrl: string | null;
}

interface MenuGroup {
  id: string;
  label: string;
  items: Array<{ label: string; href: string; badge?: string }>;
}

const CATEGORY_LINKS: Array<{ label: string; shortLabel: string; href: string; badge?: string }> = [
  { label: "Semua produk", shortLabel: "Semua", href: "/katalog" },
  { label: "Skincare bayi", shortLabel: "Skincare bayi", href: "/katalog?category=Skincare+Bayi" },
  {
    label: "Mandi & perawatan",
    shortLabel: "Mandi & perawatan",
    href: "/katalog?category=Mandi+%26+Perawatan",
  },
  {
    label: "Kesehatan & telon",
    shortLabel: "Kesehatan & telon",
    href: "/katalog?category=Kesehatan+%26+Telon",
  },
  {
    label: "Ibu & menyusui",
    shortLabel: "Ibu & menyusui",
    href: "/katalog?category=Ibu+%26+Menyusui",
  },
  { label: "Paket hemat & kado", shortLabel: "Paket hemat", href: "/katalog?bundle=true", badge: "Hemat" },
  { label: "Produk baru", shortLabel: "Produk baru", href: "/katalog?sort=newest" },
];

const MENU_GROUPS: MenuGroup[] = [
  {
    id: "kategori",
    label: "Kategori",
    items: CATEGORY_LINKS.map((c) => ({ label: c.label, href: c.href, badge: c.badge })),
  },
  {
    id: "brand",
    label: "Brand pilihan",
    items: [
      { label: "Moell", href: "/katalog?brand=Moell" },
      { label: "LOLUNA", href: "/katalog?brand=LOLUNA" },
      { label: "GENTLY", href: "/katalog?brand=GENTLY" },
      { label: "Cessa", href: "/katalog?brand=Cessa" },
      { label: "Bambi", href: "/katalog?brand=Bambi" },
      { label: "PureBB", href: "/katalog?brand=PureBB" },
      { label: "Lihat semua brand", href: "/brand" },
    ],
  },
  {
    id: "promo",
    label: "Promo & member",
    items: [
      { label: "Langganan Member Bulanan", href: "/member", badge: "Eksklusif" },
      { label: "Paket bundle spesial", href: "/katalog?bundle=true" },
      { label: "Program mitra referral", href: "/tentang-kami" },
    ],
  },
  {
    id: "pesanan",
    label: "Pesanan saya",
    items: [
      { label: "Lacak pesanan", href: "/lacak" },
      { label: "Keranjang belanja", href: "/keranjang" },
      { label: "Wishlist Bunda", href: "/wishlist" },
    ],
  },
  {
    id: "bantuan",
    label: "Info & bantuan",
    items: [
      { label: "Jam operasional & alamat toko", href: "/kontak" },
      { label: "Tentang Baby Shop by Netti", href: "/tentang-kami" },
      { label: "Pengiriman, retur & refund", href: "/legal/refund-policy" },
      { label: "Kebijakan privasi", href: "/legal/privacy-policy" },
      { label: "Syarat & ketentuan", href: "/legal/terms" },
      { label: "Hubungi kami (WhatsApp)", href: "/kontak" },
    ],
  },
];

function isSafeAvatarSrc(src: unknown): src is string {
  if (typeof src !== "string") return false;
  const trimmed = src.trim();
  return (
    trimmed.startsWith("/") ||
    /^https:\/\//i.test(trimmed) ||
    /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(trimmed)
  );
}

function readSavedProfile(): CustomerProfile {
  if (typeof window === "undefined") return { name: null, avatarUrl: null };
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return { name: null, avatarUrl: null };
    const parsed = JSON.parse(raw) as { name?: unknown; avatarUrl?: unknown };
    const name =
      typeof parsed.name === "string" && parsed.name.trim().length > 0
        ? parsed.name.trim()
        : null;
    const avatarUrl = isSafeAvatarSrc(parsed.avatarUrl) ? parsed.avatarUrl.trim() : null;
    return { name, avatarUrl };
  } catch {
    return { name: null, avatarUrl: null };
  }
}

export function StoreHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { totalItems, openDrawer } = useCart();
  const { count: wishlistCount } = useWishlist();
  const biz = getBusinessIdentity();

  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<StorefrontProductSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile>({ name: null, avatarUrl: null });
  const [avatarFailed, setAvatarFailed] = useState(false);

  const headerRef = useRef<HTMLElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Adaptive header modes per route
  const isCheckoutMode =
    pathname.startsWith("/checkout") || pathname.startsWith("/keranjang");
  const isProductDetailMode = pathname.startsWith("/produk/");

  // Sync saved customer profile ("Hello, Bunda" / "Hello, [User]" + optional avatar photo)
  useEffect(() => {
    const syncProfile = () => {
      setProfile(readSavedProfile());
      setAvatarFailed(false);
    };
    const initId = window.setTimeout(syncProfile, 0);
    window.addEventListener("storage", syncProfile);
    window.addEventListener("netti:profile-updated", syncProfile);
    return () => {
      window.clearTimeout(initId);
      window.removeEventListener("storage", syncProfile);
      window.removeEventListener("netti:profile-updated", syncProfile);
    };
  }, []);

  // Close search suggestions on outside click
  useEffect(() => {
    if (!suggestOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [suggestOpen]);

  // Escape closes popovers or right navigation drawer
  useEffect(() => {
    if (!menuOpen && !suggestOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSuggestOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen, suggestOpen]);

  // Mobile progressive scroll morph (0..72px): logo fades & collapses smoothly while search box expands left
  useEffect(() => {
    let rafId = 0;

    const applyProgress = () => {
      rafId = 0;
      const el = headerRef.current;
      if (!el) return;
      if (window.innerWidth >= 768 || isCheckoutMode) {
        el.style.setProperty("--mobile-scroll-p", "0");
        el.dataset.mobileScrolled = "false";
        return;
      }
      const y = Math.max(0, window.scrollY);
      const progress = Math.min(1, y / 72);
      el.style.setProperty("--mobile-scroll-p", progress.toFixed(3));
      el.dataset.mobileScrolled = progress > 0.08 ? "true" : "false";
    };

    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(applyProgress);
    };

    applyProgress();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pathname, isCheckoutMode]);

  // Debounced live product search (260ms) with AbortController deduplication
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      const clearId = window.setTimeout(() => {
        setSuggestions([]);
        setSearching(false);
      }, 0);
      return () => window.clearTimeout(clearId);
    }

    const cacheKey = trimmed.toLowerCase();
    const cached = SEARCH_CACHE.get(cacheKey);
    if (cached) {
      const hitId = window.setTimeout(() => {
        setSuggestions(cached);
        setSearching(false);
      }, 0);
      return () => window.clearTimeout(hitId);
    }

    const timerId = window.setTimeout(() => {
      if (searchAbortRef.current) searchAbortRef.current.abort();
      const ctrl = new AbortController();
      searchAbortRef.current = ctrl;
      setSearching(true);
      const timeoutId = window.setTimeout(() => ctrl.abort(), 5000);

      void fetch(
        `/api/storefront/catalog?q=${encodeURIComponent(trimmed)}&limit=5&page=1`,
        { signal: ctrl.signal },
      )
        .then(async (res) => {
          if (!res.ok) return;
          const json = (await res.json()) as { items?: StorefrontProductSummary[] };
          const items = (json.items ?? []).slice(0, 5);
          if (SEARCH_CACHE.size > 40) {
            const firstKey = SEARCH_CACHE.keys().next().value;
            if (firstKey) SEARCH_CACHE.delete(firstKey);
          }
          SEARCH_CACHE.set(cacheKey, items);
          setSuggestions(items);
        })
        .catch(() => {
          // ignore aborted requests
        })
        .finally(() => {
          window.clearTimeout(timeoutId);
          if (searchAbortRef.current === ctrl) setSearching(false);
        });
    }, 260);

    return () => window.clearTimeout(timerId);
  }, [query]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setSuggestOpen(false);
    router.push(trimmed ? `/katalog?q=${encodeURIComponent(trimmed)}` : "/katalog");
  }

  function handleBackFromProduct() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/katalog");
    }
  }

  const greetingText = profile.name ? `Hello, ${profile.name}` : "Hello, Bunda";
  const greetingSub = profile.name
    ? "Lihat akun, pesanan & keuntungan member"
    : "Daftar gratis 10 detik · cek promo resmi di Checkout";
  const hasAvatarImg = Boolean(profile.avatarUrl && !avatarFailed);

  const renderAvatarCircle = (sizeClass: "is-sm" | "is-md") => (
    <span className={`user-avatar-circle ${sizeClass}`} aria-hidden="true">
      {hasAvatarImg ? (
        <img
          src={profile.avatarUrl ?? ""}
          alt=""
          className="user-avatar-img"
          onError={() => setAvatarFailed(true)}
        />
      ) : (
        <StoreIcons.Account
          size={sizeClass === "is-sm" ? 15 : 20}
          weight="duotone"
          color="var(--netti-rose-dark)"
        />
      )}
    </span>
  );

  const renderSearchBox = () => (
    <div className="header-search-box-wrap" ref={searchWrapRef}>
      <form className="header-search-box" onSubmit={handleSearchSubmit} role="search">
        <span className="search-leading-icon" aria-hidden="true">
          <StoreIcons.Search size={18} weight="regular" />
        </span>
        <input
          type="search"
          className="search-input"
          placeholder="Cari skincare bayi, sabun mandi, telon, atau brand..."
          value={query}
          onFocus={() => setSuggestOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSuggestOpen(true);
          }}
          aria-label="Cari produk"
          aria-autocomplete="list"
        />
        <button type="submit" className="header-search-btn">
          <span>Cari</span>
        </button>
      </form>

      {suggestOpen && query.trim().length >= 2 && (
        <div className="search-suggest-panel" role="listbox" aria-label="Saran produk">
          {searching && suggestions.length === 0 ? (
            <div className="search-suggest-status">Mencari produk untuk Bunda...</div>
          ) : suggestions.length === 0 ? (
            <div className="search-suggest-status">
              Belum ada saran cepat untuk &ldquo;{query.trim()}&rdquo; — tekan Cari untuk melihat semua hasil.
            </div>
          ) : (
            <>
              {suggestions.map((item) => (
                <Link
                  key={item.code}
                  href={`/produk/${encodeURIComponent(item.code)}`}
                  className="search-suggest-item"
                  onClick={() => setSuggestOpen(false)}
                >
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.name}
                      width={38}
                      height={38}
                      loading="lazy"
                      decoding="async"
                      className="search-suggest-thumb"
                    />
                  ) : (
                    <span className="search-suggest-thumb is-fallback" aria-hidden="true">
                      <StoreIcons.Package size={18} weight="duotone" color="var(--netti-primary)" />
                    </span>
                  )}
                  <span className="search-suggest-copy">
                    <strong>{item.name}</strong>
                    <span>{item.brand}</span>
                  </span>
                  <span className="search-suggest-price">{formatIdr(item.price)}</span>
                </Link>
              ))}
              <Link
                href={`/katalog?q=${encodeURIComponent(query.trim())}`}
                className="search-suggest-all"
                onClick={() => setSuggestOpen(false)}
              >
                Lihat semua hasil untuk &ldquo;{query.trim()}&rdquo; →
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );

  const renderMobileCategoryChips = () => (
    <nav className="mobile-cat-strip" aria-label="Kategori cepat">
      <div className="mobile-cat-strip-inner">
        {CATEGORY_LINKS.map((cat) => (
          <Link
            key={cat.href}
            href={cat.href}
            className="mobile-cat-chip"
          >
            {cat.shortLabel}
          </Link>
        ))}
      </div>
    </nav>
  );

  return (
    <>
      {/* Top Utility Strip Tipis — Scrolls away naturally on mobile, sticky on desktop */}
      {!isCheckoutMode && (
        <div className="header-ops-bar" role="region" aria-label="Jam operasional toko">
          <div className="container header-ops-inner">
            <span className="header-ops-hours">
              <StoreIcons.Clock size={13} weight="bold" aria-hidden="true" />
              <span className="header-ops-text-desktop">
                Buka {biz.storeHours} · {biz.instantCutoff} · Ambil di Toko Gratis
              </span>
              <span className="header-ops-text-mobile">
                Buka {biz.storeHours} · {biz.instantCutoff}
              </span>
            </span>
            <nav className="header-ops-links" aria-label="Tautan cepat layanan">
              <Link href="/lacak">Lacak pesanan</Link>
              <Link href="/kontak">Jam operasional &amp; lokasi</Link>
              <Link href="/tentang-kami">Tentang kami</Link>
            </nav>
          </div>
        </div>
      )}

      <header
        ref={headerRef}
        className={`store-header store-header-clean ${isCheckoutMode ? "is-checkout-header" : ""}`}
      >
        {/* Mode 1: Checkout & Keranjang — Header Putih Ringkas Anti-Distraksi */}
        {isCheckoutMode ? (
          <div className="container header-single-row header-checkout-row">
            <div className="header-left-group">
              <Link href="/" className="brand-link" aria-label="Beranda Baby Shop by Netti">
                <Image
                  src="/brand/netti-logo-rect.png"
                  alt="Baby Shop by Netti — Caring for Every Step"
                  width={697}
                  height={362}
                  loading="eager"
                  sizes="(max-width: 767px) 118px, 150px"
                  className="brand-logo brand-logo-rect"
                />
              </Link>
              <span className="header-mode-divider" aria-hidden="true" />
              <span className="header-mode-badge">
                <StoreIcons.Verified size={15} weight="fill" aria-hidden="true" />
                <span>{pathname.startsWith("/checkout") ? "Checkout aman" : "Keranjang belanja"}</span>
              </span>
            </div>

            <div className="header-right-cluster">
              <Link href="/katalog" className="header-icon-action">
                <StoreIcons.ArrowLeft size={16} weight="bold" aria-hidden="true" />
                <span className="header-action-label">Lanjut belanja</span>
              </Link>
              <Link href="/kontak" className="header-menu-trigger">
                <span>Bantuan</span>
              </Link>
            </div>
          </div>
        ) : isProductDetailMode ? (
          /* Mode 2: Detail Produk — Kembali Cepat + Box Cari + Keranjang & Menu */
          <div className="container header-main-grid header-product-row">
            <div className="header-left-group">
              <button
                type="button"
                onClick={handleBackFromProduct}
                className="header-back-btn"
                aria-label="Kembali ke halaman sebelumnya"
              >
                <StoreIcons.ArrowLeft size={18} weight="bold" />
                <span className="header-action-label">Kembali</span>
              </button>
              <Link
                href="/"
                className="brand-link header-desktop-only"
                aria-label="Beranda Baby Shop by Netti"
              >
                <Image
                  src="/brand/netti-logo-rect.png"
                  alt="Baby Shop by Netti"
                  width={697}
                  height={362}
                  loading="eager"
                  sizes="150px"
                  className="brand-logo brand-logo-rect is-compact"
                />
              </Link>
            </div>

            {renderSearchBox()}

            <div className="header-right-cluster">
              <button
                type="button"
                onClick={() => {
                  setSuggestOpen(false);
                  setMenuOpen(false);
                  openDrawer();
                }}
                className="header-icon-action"
                aria-label={`Buka keranjang belanja (${totalItems})`}
              >
                <span className="icon-badge-wrap">
                  <StoreIcons.Cart size={21} weight="regular" />
                  {totalItems > 0 && <span className="cart-icon-badge">{totalItems}</span>}
                </span>
                <span className="header-action-label">Keranjang</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSuggestOpen(false);
                  setExpandedGroup(null);
                  setMenuOpen(true);
                }}
                className={`header-menu-trigger ${menuOpen ? "active" : ""}`}
                aria-label="Buka menu navigasi"
                aria-expanded={menuOpen}
                aria-controls="netti-right-nav-drawer"
              >
                <StoreIcons.Menu size={22} weight="bold" />
                <span className="header-menu-trigger-text">Menu</span>
              </button>
            </div>
          </div>
        ) : (
          /* Mode 3: Header Utama Putih Bersih — Mobile 1 Baris Compact (Logo fade on scroll) | Desktop Luas */
          <div className="container header-main-grid">
            <Link
              href="/"
              className="brand-link header-logo-morph"
              aria-label="Beranda Baby Shop by Netti"
            >
              <Image
                src="/brand/netti-logo-rect.png"
                alt="Baby Shop by Netti — Caring for Every Step"
                width={697}
                height={362}
                loading="eager"
                sizes="(max-width: 767px) 66px, 150px"
                className="brand-logo brand-logo-rect"
              />
            </Link>

            {renderSearchBox()}

            <div className="header-right-cluster">
              {/* Wishlist (desktop; di HP tersedia di dalam Menu Kanan) */}
              <Link
                href="/wishlist"
                className={`header-icon-action header-desktop-only ${pathname.startsWith("/wishlist") ? "active" : ""}`}
                aria-label={`Wishlist (${wishlistCount})`}
              >
                <span className="icon-badge-wrap">
                  <StoreIcons.Wishlist size={20} weight={wishlistCount > 0 ? "fill" : "regular"} />
                  {wishlistCount > 0 && <span className="cart-icon-badge">{wishlistCount}</span>}
                </span>
                <span className="header-action-label">Wishlist</span>
              </Link>

              {/* Keranjang (Desktop & HP) */}
              <button
                type="button"
                onClick={() => {
                  setSuggestOpen(false);
                  setMenuOpen(false);
                  openDrawer();
                }}
                className={`header-icon-action ${pathname.startsWith("/keranjang") ? "active" : ""}`}
                aria-label={`Buka keranjang belanja (${totalItems})`}
              >
                <span className="icon-badge-wrap">
                  <StoreIcons.Cart size={21} weight="regular" />
                  {totalItems > 0 && <span className="cart-icon-badge">{totalItems}</span>}
                </span>
                <span className="header-action-label">Keranjang</span>
              </button>

              {/* Akun (desktop — avatar lingkaran seragam dengan drawer) */}
              <Link
                href="/daftar"
                className={`header-icon-action header-desktop-only ${pathname.startsWith("/daftar") ? "active" : ""}`}
                aria-label="Akun Pelanggan"
              >
                {renderAvatarCircle("is-sm")}
                <span className="header-action-label">
                  {profile.name ? profile.name.split(" ")[0] : "Akun"}
                </span>
              </Link>

              {/* Tombol Menu ☰ (HP: garis tiga polos tanpa bubble | Desktop: pill Menu) */}
              <button
                type="button"
                onClick={() => {
                  setSuggestOpen(false);
                  setExpandedGroup(null);
                  setMenuOpen(true);
                }}
                className={`header-menu-trigger ${menuOpen ? "active" : ""}`}
                aria-label="Buka menu navigasi"
                aria-expanded={menuOpen}
                aria-controls="netti-right-nav-drawer"
              >
                <StoreIcons.Menu size={22} weight="bold" />
                <span className="header-menu-trigger-text">Menu</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile-only Swipeable Category Chips (di luar sticky header agar sticky bar tetap 1 baris ramping) */}
      {!isCheckoutMode && !isProductDetailMode && renderMobileCategoryChips()}

      {/* Panel Menu Navigasi Kanan (Logo Besar, Hello, Bunda/User + Avatar, Menu -> Submenu Expand) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="netti-right-nav-drawer"
            className="drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi Baby Shop by Netti"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMenuOpen(false);
            }}
          >
            <motion.aside
              className="drawer-panel nav-right-drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
            >
              <div className="drawer-header nav-drawer-header">
                <Link
                  href="/"
                  onClick={() => setMenuOpen(false)}
                  className="brand-link nav-drawer-brand-center"
                  aria-label="Beranda Baby Shop by Netti"
                >
                  <Image
                    src="/brand/netti-logo-rect.png"
                    alt="Baby Shop by Netti"
                    width={697}
                    height={362}
                    loading="lazy"
                    sizes="150px"
                    className="nav-drawer-logo"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Tutup menu navigasi"
                  className="mobile-sheet-close nav-drawer-close"
                >
                  <StoreIcons.Close size={18} weight="bold" />
                </button>
              </div>

              <div className="drawer-body nav-drawer-body">
                {/* Sapaan Personal User ("Hello, Bunda" / "Hello, [User]") + Avatar Foto/Ikon Presisi */}
                <div className="nav-drawer-quick">
                  <Link
                    href="/daftar"
                    onClick={() => setMenuOpen(false)}
                    className="nav-drawer-member-card"
                  >
                    {renderAvatarCircle("is-md")}
                    <div className="nav-drawer-member-copy">
                      <strong className="nav-drawer-member-title">{greetingText}</strong>
                      <span className="nav-drawer-member-sub">{greetingSub}</span>
                    </div>
                  </Link>
                </div>

                {/* Daftar Poin Menu Utama -> Klik untuk Expand Submenu (Kategori dulu, baru Brand) */}
                <nav className="nav-accordion" aria-label="Menu utama">
                  {MENU_GROUPS.map((group) => {
                    const isExpanded = expandedGroup === group.id;
                    return (
                      <div key={group.id} className="nav-accordion-group">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGroup((curr) => (curr === group.id ? null : group.id))
                          }
                          className={`nav-accordion-trigger ${isExpanded ? "is-open" : ""}`}
                          aria-expanded={isExpanded}
                        >
                          <span>{group.label}</span>
                          <StoreIcons.ChevronDown
                            size={16}
                            weight="bold"
                            className={`nav-accordion-caret ${isExpanded ? "is-open" : ""}`}
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.16, ease: "easeOut" }}
                              style={{ overflow: "hidden" }}
                            >
                              <ul className="nav-submenu-list">
                                {group.items.map((sub) => (
                                  <li key={sub.href + sub.label}>
                                    <Link
                                      href={sub.href}
                                      onClick={() => setMenuOpen(false)}
                                      className="nav-submenu-link"
                                    >
                                      <span>{sub.label}</span>
                                      {sub.badge && (
                                        <span className="nav-submenu-badge">{sub.badge}</span>
                                      )}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </nav>
              </div>

              <div className="drawer-footer">
                <Link
                  href="/katalog"
                  onClick={() => setMenuOpen(false)}
                  className="btn btn-cta"
                  style={{ width: "100%" }}
                >
                  <span>Mulai belanja sekarang</span>
                  <StoreIcons.ArrowRight size={17} weight="bold" />
                </Link>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
