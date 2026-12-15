"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const SPLASH_SEEN_KEY = "netti_splash_seen_v1";

/**
 * Clean brand wordmark loading screen ("Netti") inspired by Lilla.id.
 * Font family uses CSS variable `--font-brand-display` so changing to a custom brand font later is a 1-line swap.
 */
export function NettiWordmarkLoader({ label = "Netti" }: { label?: string }) {
  return (
    <div className="netti-splash-wordmark" aria-label={`Memuat ${label}`}>
      <span className="netti-splash-text-base" aria-hidden="true">
        {label}
      </span>
      <span className="netti-splash-text-fill" aria-hidden="true">
        {label}
      </span>
    </div>
  );
}

export function BrandSplashLoader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SPLASH_SEEN_KEY) === "1") return;
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        window.sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
        return;
      }
      window.sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
    } catch {
      return;
    }

    const showId = window.setTimeout(() => setVisible(true), 0);
    const hideId = window.setTimeout(() => setVisible(false), 820);
    return () => {
      window.clearTimeout(showId);
      window.clearTimeout(hideId);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="netti-splash-overlay"
          role="status"
          aria-live="polite"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
        >
          <NettiWordmarkLoader label="Netti" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
