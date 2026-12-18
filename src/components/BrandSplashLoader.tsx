import React from "react";

/**
 * Clean brand wordmark loading screen ("Netti") inspired by Lilla.id.
 * Font family uses CSS variable `--font-brand-display` so changing to a custom brand font later is a 1-line swap.
 *
 * The old fixed 820ms splash overlay was removed so the homepage LCP is not blocked by
 * client hydration or a clip-path animation.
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
