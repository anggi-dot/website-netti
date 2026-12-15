import React from "react";
import Link from "next/link";
import { ArrowRight, Lightning, Sparkle } from "./icons/StoreIcons";
import { PromoCountdown } from "./PromoCountdown";
import { sanitizeClientHref } from "@/lib/url-safe";
import type { StorefrontReferralProgram, WebsiteBannerDto } from "@/lib/types";

function SlotLink({
  banner,
  className,
  children,
}: {
  banner: WebsiteBannerDto;
  className?: string;
  children: React.ReactNode;
}) {
  const safeHref = sanitizeClientHref(banner.linkUrl, { allowRelative: true, fallback: "/katalog" });
  const isExternal =
    (banner.linkType === "EXTERNAL" || /^https?:\/\//i.test(safeHref)) &&
    /^https?:\/\//i.test(safeHref);
  if (isExternal) {
    return (
      <a
        href={safeHref}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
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

export function TripleRowBanners({ banners }: { banners: WebsiteBannerDto[] }) {
  if (banners.length === 0) return null;

  return (
    <section className="section" style={{ marginTop: 16 }} aria-label="Banner promo 3 kolom">
      <div className="triple-row-grid">
        {banners.slice(0, 3).map((banner) => (
          <SlotLink key={banner.id} banner={banner} className="triple-row-card">
            <div className="triple-row-copy">
              <strong className="triple-row-title">{banner.title}</strong>
              {banner.subtitle && (
                <p className="triple-row-sub">{banner.subtitle}</p>
              )}
              <span className="triple-row-cta">
                <span>{banner.ctaLabel || "Lihat Koleksi"}</span>
                <ArrowRight size={14} weight="bold" />
              </span>
            </div>
            <div className="triple-row-media">
              <picture>
                <source
                  media="(max-width: 767px)"
                  srcSet={banner.imageUrlMobile || banner.imageUrlDesktop}
                />
                <img
                  src={banner.imageUrlDesktop}
                  alt={banner.title}
                  width={320}
                  height={220}
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
          </SlotLink>
        ))}
      </div>
    </section>
  );
}

export function FlashSaleStripBanner({ banner }: { banner?: WebsiteBannerDto | null }) {
  if (!banner) return null;

  const endText = banner.endDate
    ? `Berlaku s/d ${new Date(banner.endDate).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })}`
    : null;

  return (
    <section className="section" style={{ marginTop: 18 }} aria-label="Strip promo aktif">
      <div className="flash-strip-banner">
        <div className="flash-strip-left">
          <span className="flash-strip-badge">
            <Lightning size={14} weight="fill" />
            <span>Promo Spesial</span>
          </span>
          <div className="flash-strip-copy">
            <strong>{banner.title}</strong>
            {banner.subtitle && <p>{banner.subtitle}</p>}
            {(endText || banner.endDate) && (
              <div className="flash-strip-meta-row">
                {endText && <span className="flash-strip-schedule">{endText}</span>}
                {banner.endDate && <PromoCountdown endDate={banner.endDate} />}
              </div>
            )}
          </div>
        </div>

        <SlotLink banner={banner} className="btn flash-strip-cta">
          <span>{banner.ctaLabel || "Belanja promo"}</span>
          <ArrowRight size={16} weight="bold" />
        </SlotLink>
      </div>
    </section>
  );
}

export function BottomCommunityBanner({
  banner,
  referralProgram,
}: {
  banner?: WebsiteBannerDto | null;
  referralProgram?: StorefrontReferralProgram | null;
}) {
  if (!banner) return null;
  const pct = referralProgram?.commissionPct ?? 2;
  const days = referralProgram?.cookieDays ?? 14;

  return (
    <section className="section" aria-label="Komunitas dan Mitra Referral">
      <div className="community-banner">
        <div className="community-banner-copy">
          <span className="referral-pill">
            <Sparkle size={14} weight="fill" />
            <span>
              Komunitas Bunda · Komisi {pct}% · Berlaku {days} hari
            </span>
          </span>
          <h2>{banner.title}</h2>
          {banner.subtitle && <p>{banner.subtitle}</p>}
          <div className="referral-banner-actions" style={{ marginTop: 14 }}>
            <SlotLink banner={banner} className="btn btn-cta">
              <span>{banner.ctaLabel || "Gabung Mitra"}</span>
              <ArrowRight size={16} weight="bold" />
            </SlotLink>
            <Link href="/tentang-kami" className="btn btn-outline">
              <span>Pelajari Program</span>
            </Link>
          </div>
        </div>
        <div className="community-banner-media">
          <picture>
            <source
              media="(max-width: 767px)"
              srcSet={banner.imageUrlMobile || banner.imageUrlDesktop}
            />
            <img
              src={banner.imageUrlDesktop}
              alt={banner.title}
              width={640}
              height={320}
              loading="lazy"
              decoding="async"
            />
          </picture>
        </div>
      </div>
    </section>
  );
}
