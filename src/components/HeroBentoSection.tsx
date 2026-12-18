"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";
import { sanitizeClientHref } from "@/lib/url-safe";
import type { StorefrontBanner, WebsiteBannerDto } from "@/lib/types";

interface NormalizedSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  imageUrlDesktop: string;
  imageUrlMobile: string;
  linkUrl: string;
  isExternal: boolean;
}

function BannerAnchor({
  href,
  isExternal,
  className,
  children,
}: {
  href: string;
  isExternal: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const safeHref = sanitizeClientHref(href, { allowRelative: true, fallback: "/katalog" });
  if (isExternal && /^https?:\/\//i.test(safeHref)) {
    return (
      <a href={safeHref} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link href={safeHref} className={className}>
      {children}
    </Link>
  );
}

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({ opacity: 0, x: dir >= 0 ? 22 : -22 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir >= 0 ? -22 : 22 }),
};

export function HeroBentoSection({
  heroSlides,
  sideTop,
  sideBottom,
  legacyBanners = [],
}: {
  heroSlides: WebsiteBannerDto[];
  sideTop?: WebsiteBannerDto | null;
  sideBottom?: WebsiteBannerDto | null;
  legacyBanners?: StorefrontBanner[];
}) {
  const slides: NormalizedSlide[] =
    heroSlides.length > 0
      ? heroSlides.map((b) => ({
          id: b.id,
          eyebrow: "Pilihan Bunda · Baby Shop by Netti",
          title: b.title,
          subtitle:
            b.subtitle ||
            "Produk ori pilihan Bunda, siap kirim langsung dari toko kami.",
          ctaLabel: b.ctaLabel || "Belanja sekarang",
          imageUrlDesktop: b.imageUrlDesktop || "/banners/hero-skincare.webp",
          imageUrlMobile: b.imageUrlMobile || b.imageUrlDesktop || "/banners/hero-skincare.webp",
          linkUrl: b.linkUrl || "/katalog",
          isExternal: b.linkType === "EXTERNAL" || /^https?:\/\//i.test(b.linkUrl),
        }))
      : legacyBanners.length > 0
        ? legacyBanners.map((b, idx) => {
            const fallbackImg = idx % 2 === 0 ? "/banners/hero-skincare.webp" : "/banners/hero-bundle.webp";
            const img =
              b.imageUrl && !b.imageUrl.includes("netti-logo-stacked")
                ? b.imageUrl
                : fallbackImg;
            return {
              id: b.id,
              eyebrow: "Pilihan Bunda · Baby Shop by Netti",
              title: b.title,
              subtitle:
                b.subtitle ||
                "Produk ori langsung dari toko Baby Shop by Netti, pengiriman cepat & aman.",
              ctaLabel: b.ctaLabel || "Lihat katalog",
              imageUrlDesktop: img,
              imageUrlMobile: img,
              linkUrl: b.targetUrl || "/katalog",
              isExternal: false,
            };
          })
        : [
            {
              id: "fallback-1",
              eyebrow: "Pilihan Bunda · Baby Shop by Netti",
              title: "Koleksi Skincare & Perawatan Si Kecil",
              subtitle:
                "Caring for Every Step. Semua produk 100% original dan siap kirim langsung dari toko kami.",
              ctaLabel: "Belanja sekarang",
              imageUrlDesktop: "/banners/hero-skincare.webp",
              imageUrlMobile: "/banners/hero-skincare.webp",
              linkUrl: "/katalog",
              isExternal: false,
            },
            {
              id: "fallback-2",
              eyebrow: "Paket Bundle Hemat",
              title: "Bundling Perawatan Si Kecil Lebih Hemat & Praktis",
              subtitle:
                "Bisa kirim instan GoSend/Grab atau ambil langsung di toko kami tanpa ongkir.",
              ctaLabel: "Lihat paket bundle",
              imageUrlDesktop: "/banners/hero-bundle.webp",
              imageUrlMobile: "/banners/hero-bundle.webp",
              linkUrl: "/katalog?bundle=true",
              isExternal: false,
            },
          ];

  const [[index, direction], setSlideState] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);

  const safeIndex = index < slides.length ? index : 0;
  const current = slides[safeIndex] ?? slides[0];

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setSlideState(([curr]) => [(curr + 1) % slides.length, 1]);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  function goPrev() {
    setSlideState(([curr]) => [(curr - 1 + slides.length) % slides.length, -1]);
  }

  function goNext() {
    setSlideState(([curr]) => [(curr + 1) % slides.length, 1]);
  }

  function goTo(targetIdx: number) {
    setSlideState(([curr]) => [targetIdx, targetIdx >= curr ? 1 : -1]);
  }

  const sideBanners = [sideTop, sideBottom].filter((b): b is WebsiteBannerDto => Boolean(b));

  return (
    <section
      className={`hero-bento ${sideBanners.length > 0 ? "has-sides" : ""}`}
      aria-label="Banner utama dan promo sorotan"
    >
      {/* Main HERO_SLIDER */}
      <div
        className="hero-carousel hero-mode-photo"
        style={{ marginTop: 0 }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            drag={slides.length > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={(_e, info) => {
              if (slides.length <= 1) return;
              // Fling gesture (velocity or distance threshold)
              if (info.offset.x < -48 || info.velocity.x < -340) {
                goNext();
              } else if (info.offset.x > 48 || info.velocity.x > 340) {
                goPrev();
              }
            }}
            className="hero-slide has-photo"
          >
            <div className="hero-bg-photo-wrap" aria-hidden="true">
              <picture>
                <source media="(max-width: 767px)" srcSet={current.imageUrlMobile} />
                <img
                  src={current.imageUrlDesktop}
                  alt=""
                  width={1440}
                  height={560}
                  loading="eager"
                  fetchPriority={safeIndex === 0 ? "high" : "auto"}
                  sizes="(max-width: 767px) 100vw, 900px"
                  decoding="sync"
                  className="hero-bg-photo"
                />
              </picture>
              <div className="hero-bg-scrim" />
            </div>

            <div className="hero-copy">
              <span className="hero-eyebrow">
                <StoreIcons.Verified size={15} weight="fill" />
                <span>{current.eyebrow}</span>
              </span>
              <h1 className="hero-title">{current.title}</h1>
              <p className="hero-subtitle">{current.subtitle}</p>
              <div className="hero-actions">
                <BannerAnchor href={current.linkUrl} isExternal={current.isExternal} className="btn btn-cta">
                  <span>{current.ctaLabel}</span>
                  <StoreIcons.ArrowRight size={17} weight="bold" />
                </BannerAnchor>
                <Link href="/brand" className="btn btn-outline hero-btn-secondary">
                  <span>Lihat brand</span>
                </Link>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              className="hero-nav-btn hero-nav-prev"
              onClick={goPrev}
              aria-label="Banner sebelumnya"
            >
              <StoreIcons.ArrowLeft size={16} weight="bold" />
            </button>
            <button
              type="button"
              className="hero-nav-btn hero-nav-next"
              onClick={goNext}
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
                  onClick={() => goTo(idx)}
                  className={`hero-dot ${idx === safeIndex ? "active" : ""}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* HERO_SIDE_TOP & HERO_SIDE_BOTTOM */}
      {sideBanners.length > 0 && (
        <div className="hero-side-stack" aria-label="Promo sorotan samping">
          {sideBanners.map((b, idx) => {
            const isExt = b.linkType === "EXTERNAL" || /^https?:\/\//i.test(b.linkUrl);
            return (
              <BannerAnchor
                key={b.id}
                href={b.linkUrl || "/katalog"}
                isExternal={isExt}
                className="hero-side-card"
              >
                <div className="hero-side-copy">
                  <span className="hero-side-pill">
                    {idx === 0 ? "Sorotan pilihan" : "Favorit Bunda"}
                  </span>
                  <strong className="hero-side-title">{b.title}</strong>
                  {b.subtitle && <span className="hero-side-sub">{b.subtitle}</span>}
                  <span className="hero-side-cta">
                    <span>{b.ctaLabel || "Lihat promo"}</span>
                    <StoreIcons.ArrowRight size={14} weight="bold" />
                  </span>
                </div>
                <div className="hero-side-media">
                  <picture>
                    <source media="(max-width: 767px)" srcSet={b.imageUrlMobile || b.imageUrlDesktop} />
                    <img
                      src={b.imageUrlDesktop}
                      alt={b.title}
                      width={320}
                      height={220}
                      loading="lazy"
                      decoding="async"
                      sizes="(max-width: 767px) 45vw, 320px"
                    />
                  </picture>
                </div>
              </BannerAnchor>
            );
          })}
        </div>
      )}
    </section>
  );
}
