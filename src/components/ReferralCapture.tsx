"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { normalizeClientReferralAlias } from "@/lib/url-safe";

export const REFERRAL_STORAGE_KEY = "netti_referral_alias_v1";

export function ReferralCapture() {
  const searchParams = useSearchParams();
  const rawRef = searchParams.get("ref");

  useEffect(() => {
    const alias = normalizeClientReferralAlias(rawRef);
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
