"use client";

import React from "react";
import { motion } from "motion/react";
import { ArrowRight, Sparkle } from "./icons/StoreIcons";
import { sanitizeClientHref } from "@/lib/url-safe";
import type { StorefrontLiveStream } from "@/lib/types";

const PLATFORM_LABELS: Record<StorefrontLiveStream["platform"], string> = {
  TIKTOK: "TikTok Live",
  SHOPEE: "Shopee Live",
  INSTAGRAM: "Instagram Live",
  YOUTUBE: "YouTube Live",
};

export function LiveShoppingBanner({ live }: { live?: StorefrontLiveStream | null }) {
  if (!live || !live.isLive || !live.url) return null;
  const safeLiveUrl = sanitizeClientHref(live.url, { allowRelative: false, fallback: "" });
  if (!safeLiveUrl) return null;

  const platformLabel = PLATFORM_LABELS[live.platform] ?? "Live Shopping";

  return (
    <motion.section
      aria-label="Siaran Live Shopping aktif"
      className="live-banner"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="live-banner-left">
        <span className="live-badge">
          <span className="live-dot" aria-hidden="true" />
          <span>LIVE · {platformLabel}</span>
        </span>
        <div className="live-copy">
          <strong className="live-title">{live.title || "Baby Shop by Netti Sedang Live!"}</strong>
          {live.promoNote && (
            <span className="live-note">
              <Sparkle size={14} weight="fill" />
              <span>{live.promoNote}</span>
            </span>
          )}
        </div>
      </div>

      <motion.a
        href={safeLiveUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="live-cta"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
      >
        <span>Tonton Live</span>
        <ArrowRight size={16} weight="bold" />
      </motion.a>
    </motion.section>
  );
}
