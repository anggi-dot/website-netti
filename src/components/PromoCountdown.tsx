"use client";

import React, { useEffect, useState } from "react";
import { ClockCountdown } from "@/components/icons/StoreIcons";
import { computeRemainingTime, type CountdownParts } from "@/lib/countdown";

export { computeRemainingTime, type CountdownParts };

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function PromoCountdown({
  endDate,
  label = "Berakhir dalam",
  compact = false,
}: {
  endDate?: string | null;
  label?: string;
  compact?: boolean;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    if (!endDate) return;
    const initId = window.setTimeout(() => setNowMs(Date.now()), 0);
    const intervalId = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.clearTimeout(initId);
      window.clearInterval(intervalId);
    };
  }, [endDate]);

  if (!endDate || nowMs === null) return null;
  const remaining = computeRemainingTime(endDate, nowMs);
  if (!remaining) return null;

  if (remaining.expired) {
    return (
      <span className={`promo-countdown is-expired ${compact ? "is-compact" : ""}`} role="status">
        <ClockCountdown size={13} weight="bold" aria-hidden="true" />
        <span>Periode Promo Berakhir</span>
      </span>
    );
  }

  return (
    <span
      className={`promo-countdown ${compact ? "is-compact" : ""}`}
      aria-label={`${label} ${remaining.days} hari ${remaining.hours} jam ${remaining.minutes} menit ${remaining.seconds} detik`}
    >
      <ClockCountdown size={14} weight="bold" aria-hidden="true" />
      <span className="promo-countdown-label">{label}</span>
      <span className="promo-countdown-digits">
        {remaining.days > 0 ? `${remaining.days}h ` : ""}
        {pad2(remaining.hours)}:{pad2(remaining.minutes)}:{pad2(remaining.seconds)}
      </span>
    </span>
  );
}
