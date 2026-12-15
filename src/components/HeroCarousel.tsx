"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";
import { formatIdr } from "@/lib/format";
import type { StorefrontBanner, StorefrontProductSummary } from "@/lib/types";

const DEFAULT_BANNER_PHOTOS = [
  "/banners/hero-skincare.jpg",
  "/banners/hero-bundle.jpg",
] as const;

function resolveBannerPhotoUrl(imageUrl: string | null | undefined, index: number): string {
  const trimmed = (imageUrl || "").trim();
  if (
    !trimmed ||
    trimmed.includes("netti-logo-stacked.png") ||
    trimmed.includes("netti-logo-horizontal.png")
  ) {
    return DEFAULT_BANNER_PHOTOS[index % DEFAULT_BANNER_PHOTOS.length];
  }
  return trimmed;
}

function isCustomBannerPhoto(imageUrl: string | null | undefined): boolean {
  if (!imageUrl) return false;
  const trimmed = imageUrl.trim();
  if (!trimmed) return false;
  return !trimmed.includes("netti-logo-stacked.png") && !trimmed.includes("netti-logo-horizontal.png");
}

function HeroShowcaseCard({
  product,
  variant,
}: {
  product: StorefrontProductSummary;
  variant: "primary" | "secondary";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      href={`/produk/${encodeURIComponent(product.code)}`}
      className={`hero-showcase-card ${variant}`}
    >
      <div className="hero-showcase-thumb">
        {product.thumbnailUrl && !imgFailed ? (
          <img
            src={product.thumbnailUrl}
            alt={product.name}
            loading="eager"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <StoreIcons.Package size={30} weight="duotone" color="#F74D8B" />
        )}
        {product.isBundle && <span className="hero-showcase-tag">Bundle</span>}
      </div>
      <div className="hero-showcase-info">
        <span className="hero-showcase-brand">{product.brand || "Baby Shop by Netti"}</span>
        <strong className="hero-showcase-name">{product.name}</strong>
        <span className="hero-showcase-price">{formatIdr(product.price)}</span>
      </div>
    </Link>
  );
}

export function HeroCarousel({
  banners,
  featuredProducts = [],
}: {
  banners: StorefrontBanner[];
  featuredProducts?: StorefrontProductSummary[];
}) {
  const slides =
    banners.length > 0
      ? banners.map((b, idx) => ({
          id: b.id,
          eyebrow: "Kampanye Resmi Baby Shop by Netti",
          title: b.title,
          subtitle:
            b.subtitle ||
            "Produk asli dengan ketersediaan stok real-time terhubung langsung ke kasir Netti POS.",
          imageUrl: resolveBannerPhotoUrl(b.imageUrl, idx),
          targetUrl: b.targetUrl || "/katalog",
          ctaLabel: b.ctaLabel || "Lihat Katalog",
        }))
      : [
          {
            id: "default-1",
            eyebrow: "Stok Real-Time Terintegrasi Netti POS",
            title: "Perlengkapan Bayi & Skincare Pilihan Bunda, Langsung dari Toko Resmi",
            subtitle:
              "Caring for Every Step. Semua produk, varian, dan ketersediaan stok sinkron langsung dengan kasir Baby Shop by Netti.",
            imageUrl: DEFAULT_BANNER_PHOTOS[0],
            targetUrl: "/katalog",
            ctaLabel: "Belanja Sekarang",
          },
          {
            id: "default-2",
            eyebrow: "Paket Bundle Hemat",
            title: "Bundling Perawatan Bayi Lebih Praktis & Terverifikasi POS",
            subtitle:
              "Stok paket bundle dihitung otomatis dari komponen fisik di toko. Tersedia Kurir Instan GoSend/Grab & Ambil di Toko Rp 0.",
            imageUrl: DEFAULT_BANNER_PHOTOS[1],
            targetUrl: "/katalog?bundle=true",
            ctaLabel: "Lihat Paket Bundle",
          },
        ];

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [photoFailedMap, setPhotoFailedMap] = useState<Record<string, boolean>>({});
  const safeIndex = index < slides.length ? index : 0;
  const current = slides[safeIndex] ?? slides[0];

  const hasPhoto =
    isCustomBannerPhoto(current.imageUrl) && !photoFailedMap[current.id];

  const showcaseItems = featuredProducts.slice(0, 2);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((curr) => (curr + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  function handlePrev() {
    setIndex((curr) => (curr - 1 + slides.length) % slides.length);
  }

  function handleNext() {
    setIndex((curr) => (curr + 1) % slides.length);
  }

  return (
    <section
      className={`hero-carousel ${hasPhoto ? "hero-mode-photo" : "hero-mode-editorial"}`}
      aria-label="Banner utama"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Ambient Soft-Rose Depth Orbs (Editorial Mode) */}
      {!hasPhoto && (
        <div className="hero-ambient" aria-hidden="true">
          <span className="hero-orb hero-orb-rose" />
          <span className="hero-orb hero-orb-peach" />
        </div>
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={current.id}
          className={`hero-slide ${hasPhoto ? "has-photo" : ""}`}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {hasPhoto && (
            <div className="hero-bg-photo-wrap" aria-hidden="true">
              <img
                src={current.imageUrl}
                alt=""
                className="hero-bg-photo"
                onError={() =>
                  setPhotoFailedMap((prev) => ({ ...prev, [current.id]: true }))
                }
              />
              <div className="hero-bg-scrim" />
            </div>
          )}

          <div className="hero-copy">
            <span className="hero-eyebrow">
              <StoreIcons.Verified size={15} weight="fill" />
              <span>{current.eyebrow}</span>
            </span>
            <h1 className="hero-title">{current.title}</h1>
            <p className="hero-subtitle">{current.subtitle}</p>
            <div className="hero-actions">
              <Link href={current.targetUrl} className="btn btn-cta">
                <span>{current.ctaLabel}</span>
                <StoreIcons.ArrowRight size={17} weight="bold" />
              </Link>
              <Link href="/brand" className="btn btn-outline hero-btn-secondary">
                <span>Jelajahi Brand</span>
              </Link>
            </div>
          </div>

          {!hasPhoto && (
            <div className="hero-visual">
              {showcaseItems.length > 0 ? (
                <div className="hero-showcase-stage">
                  {showcaseItems.map((product, idx) => (
                    <HeroShowcaseCard
                      key={product.code}
                      product={product}
                      variant={idx === 0 ? "primary" : "secondary"}
                    />
                  ))}
                </div>
              ) : (
                <div className="hero-brand-card">
                  <img
                    src="/brand/netti-logo-stacked.png"
                    alt="Baby Shop by Netti"
                    className="hero-brand-logo"
                  />
                  <span className="hero-brand-caption">Caring for Every Step</span>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="hero-nav-btn hero-nav-prev"
            onClick={handlePrev}
            aria-label="Banner sebelumnya"
          >
            <StoreIcons.ArrowLeft size={16} weight="bold" />
          </button>
          <button
            type="button"
            className="hero-nav-btn hero-nav-next"
            onClick={handleNext}
            aria-label="Banner berikutnya"
          >
            <StoreIcons.ArrowRight size={16} weight="bold" />
          </button>
          <div className="hero-dots" role="tablist" aria-label="Pilih slide banner">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className={`hero-dot ${idx === safeIndex ? "active" : ""}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
