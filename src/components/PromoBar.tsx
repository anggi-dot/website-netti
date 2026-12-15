"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { CheckCircle, Gift } from "./icons/StoreIcons";
import { PromoCountdown } from "./PromoCountdown";
import { formatIdr } from "@/lib/format";
import type { StorefrontPromoVoucher } from "@/lib/types";

export const CLAIMED_VOUCHER_KEY = "netti_claimed_voucher_v1";

export function PromoBar({ vouchers }: { vouchers?: StorefrontPromoVoucher[] }) {
  const [claimedCode, setClaimedCode] = useState<string | null>(null);
  const active = vouchers?.[0];
  if (!active) return null;

  async function handleClaim() {
    if (!active) return;
    try {
      window.localStorage.setItem(CLAIMED_VOUCHER_KEY, active.code);
    } catch {
      // ignore storage errors
    }
    try {
      await navigator.clipboard?.writeText(active.code);
    } catch {
      // clipboard optional on non-HTTPS localhost/LAN
    }
    setClaimedCode(active.code);
    toast.success(`Voucher ${active.code} siap dipakai!`, {
      description: "Kode otomatis terisi saat Bunda masuk ke halaman Checkout.",
      duration: 2800,
    });
    window.setTimeout(() => setClaimedCode(null), 3600);
  }

  const benefitText =
    active.type === "FREE_SHIPPING"
      ? `Subsidi ongkir s/d ${formatIdr(active.maxSubsidyCapRp)} (min. belanja ${formatIdr(active.minSpendRp)})`
      : active.type === "VOUCHER_PCT"
        ? `Potongan ${active.discountValue}% (min. belanja ${formatIdr(active.minSpendRp)})`
        : `Potongan ${formatIdr(active.discountValue)} (min. belanja ${formatIdr(active.minSpendRp)})`;

  const isClaimed = claimedCode === active.code;

  return (
    <section className="promo-bar" aria-label="Promo voucher aktif">
      <div className="promo-bar-copy">
        <span className="promo-bar-icon" aria-hidden="true">
          <Gift size={18} weight="duotone" color="var(--netti-primary)" />
        </span>
        <div className="promo-bar-text">
          <strong>{active.name}</strong>
          <span>{benefitText}</span>
          {active.endDate && <PromoCountdown endDate={active.endDate} compact />}
        </div>
      </div>

      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.12 }}
        onClick={handleClaim}
        className={`btn promo-claim-btn ${isClaimed ? "claimed" : "btn-soft"}`}
        aria-live="polite"
      >
        {isClaimed ? (
          <>
            <CheckCircle size={16} weight="fill" />
            <span>Terklaim: {active.code}</span>
          </>
        ) : (
          <span>Klaim {active.code}</span>
        )}
      </motion.button>
    </section>
  );
}
