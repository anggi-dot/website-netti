"use client";

import React from "react";
import { motion } from "motion/react";
import { Minus, Plus } from "./icons/StoreIcons";

interface QuantityStepperProps {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  disabled = false,
  onChange,
}: QuantityStepperProps) {
  const safeMax = max > 0 ? max : 99;
  const canDec = !disabled && value > min;
  const canInc = !disabled && value < safeMax;

  return (
    <div className="qty-stepper" role="group" aria-label="Atur jumlah produk">
      <motion.button
        type="button"
        className="qty-stepper-btn"
        disabled={!canDec}
        onClick={() => onChange(Math.max(min, value - 1))}
        whileTap={canDec ? { scale: 0.9 } : undefined}
        transition={{ duration: 0.15, ease: "easeOut" }}
        aria-label="Kurangi jumlah"
      >
        <Minus size={14} weight="bold" />
      </motion.button>
      <span className="qty-stepper-val" aria-live="polite">
        {value}
      </span>
      <motion.button
        type="button"
        className="qty-stepper-btn"
        disabled={!canInc}
        onClick={() => onChange(Math.min(safeMax, value + 1))}
        whileTap={canInc ? { scale: 0.9 } : undefined}
        transition={{ duration: 0.15, ease: "easeOut" }}
        aria-label="Tambah jumlah"
      >
        <Plus size={14} weight="bold" />
      </motion.button>
    </div>
  );
}
