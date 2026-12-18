"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { sanitizeReferralQueryParam } from "@/lib/referral-links";

export const REFERRAL_STORAGE_KEY = "netti_referral_alias_v1";

export function ReferralCapture() {
  const searchParams = useSearchParams();
  const rawRef = searchParams.get("ref");

  useEffect(() => {
    const alias = sanitizeReferralQueryParam(rawRef);
    if (!alias) return;
    if (alias.length < 3) return;

    try {
      const prev = window.localStorage.getItem(REFERRAL_STORAGE_KEY);
      window.localStorage.setItem(REFERRAL_STORAGE_KEY, alias);
      if (prev !== alias) {
        toast.info(`Tautan Mitra "${alias}" aktif`, {
          description: "Pesanan Anda mendukung Mitra Referral Baby Shop by Netti.",
          duration: 2600,
        });
      }
    } catch {
      // ignore storage errors
    }

    // Server-validated, rate-limited attribution + HttpOnly cookie
    void fetch("/api/storefront/referral/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alias }),
    }).catch(() => {
      // non-blocking attribution ping
    });
  }, [rawRef]);

  return null;
}
