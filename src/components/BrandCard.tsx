"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { StorefrontBrand } from "@/lib/types";

export const BrandCard = React.memo(function BrandCard({
  brand,
  fallbackImageUrl,
}: {
  brand: StorefrontBrand;
  fallbackImageUrl?: string | null;
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const showLogo = Boolean(brand.logoUrl && !logoFailed);
  const showProductPhoto = Boolean(!showLogo && fallbackImageUrl && !photoFailed);

  return (
    <Link
      href={`/katalog?brand=${encodeURIComponent(brand.name)}`}
      className="brand-card"
    >
      <div className="brand-card-media">
        {showLogo ? (
          <img
            src={brand.logoUrl ?? ""}
            alt={`Logo brand ${brand.name}`}
            width={112}
            height={56}
            className="brand-card-logo"
            sizes="(max-width: 767px) 28vw, 112px"
            loading="lazy"
            decoding="async"
            onError={() => setLogoFailed(true)}
          />
        ) : showProductPhoto ? (
          <img
            src={fallbackImageUrl ?? ""}
            alt={`Koleksi produk ${brand.name}`}
            width={112}
            height={68}
            className="brand-card-photo"
            sizes="(max-width: 767px) 28vw, 112px"
            loading="lazy"
            decoding="async"
            onError={() => setPhotoFailed(true)}
          />
        ) : (
          <span className="brand-card-fallback">{brand.name}</span>
        )}
      </div>
      <span className="brand-card-name">{brand.name}</span>
    </Link>
  );
});
