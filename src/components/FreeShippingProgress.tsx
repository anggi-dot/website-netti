"use client";

import React from "react";
import { motion } from "motion/react";
import { CheckCircle, Truck } from "./icons/StoreIcons";
import { formatIdr } from "@/lib/format";

/**
 * Only rendered when checkout has a BOS-validated FREE_SHIPPING voucher. The
 * thresholds, subsidy cap, and code always come from Netti BOS; nothing is
 * hardcoded here.
 */
export function FreeShippingProgress({
  subtotal,
  thresholdRp,
  subsidyRp,
  voucherCode,
}: {
  subtotal: number;
  thresholdRp: number;
  subsidyRp: number;
  voucherCode: string;
}) {
  if (
    !Number.isFinite(thresholdRp) ||
    thresholdRp <= 0 ||
    !Number.isFinite(subsidyRp) ||
    subsidyRp <= 0 ||
    !voucherCode.trim()
  ) {
    return null;
  }

  const safeSubtotal = Math.max(0, subtotal);
  const ratio = Math.min(1, safeSubtotal / Math.max(1, thresholdRp));
  const pct = Math.round(ratio * 100);
  const remaining = Math.max(0, thresholdRp - safeSubtotal);
  const unlocked = remaining === 0;

  return (
    <motion.div
      key={unlocked ? "unlocked" : "progress"}
      initial={unlocked ? { scale: 0.985, opacity: 0.92 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={`shipping-progress-card ${unlocked ? "unlocked peak-unlocked" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="shipping-progress-head">
        <span className="shipping-progress-head-left">
          {unlocked ? (
            <CheckCircle size={18} weight="fill" color="#15623E" />
          ) : (
            <Truck size={18} weight="duotone" color="#F74D8B" />
          )}
          <span>
            {unlocked
              ? `Selamat! Subsidi ongkir hingga ${formatIdr(subsidyRp)} terbuka (${voucherCode}).`
              : `Tambah ${formatIdr(remaining)} untuk subsidi ongkir hingga ${formatIdr(subsidyRp)}`}
          </span>
        </span>
        <span className="shipping-progress-pct">{pct}%</span>
      </div>

      <div className="shipping-progress-track" aria-hidden="true">
        <motion.div
          className="shipping-progress-fill"
          initial={false}
          animate={{ scaleX: ratio }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>

      <div className="shipping-progress-steps">
        <span>Rp 0</span>
        <span>{formatIdr(Math.round(thresholdRp / 2))}</span>
        <strong>{formatIdr(thresholdRp)} · Subsidi ongkir</strong>
      </div>
    </motion.div>
  );
}
