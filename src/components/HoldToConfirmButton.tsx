"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";

interface HoldToConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  confirmedLabel?: string;
  confirmed?: boolean;
  disabled?: boolean;
  holdDurationMs?: number;
  variant?: "cta" | "soft";
  className?: string;
  style?: React.CSSProperties;
  icon?: React.ReactNode;
  confirmedIcon?: React.ReactNode;
  onConfirm: () => void | Promise<void>;
}

export function HoldToConfirmButton({
  label,
  holdingLabel = "Tahan terus...",
  confirmedLabel,
  confirmed = false,
  disabled = false,
  holdDurationMs = 650,
  variant = "cta",
  className = "",
  style,
  icon,
  confirmedIcon,
  onConfirm,
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function startHold() {
    if (disabled || confirmed) return;
    firedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const ratio = Math.min(1, elapsed / holdDurationMs);
      setProgress(ratio);

      if (ratio >= 1 && !firedRef.current) {
        firedRef.current = true;
        cancelHold();
        try {
          navigator.vibrate?.(15);
        } catch {
          // vibrate optional
        }
        void onConfirm();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled || confirmed) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void onConfirm();
    }
  }

  return (
    <motion.button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={handleKeyDown}
      whileTap={disabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
      className={`hold-confirm-btn ${variant === "soft" ? "variant-soft" : ""} ${className}`}
      style={style}
      aria-label={confirmed && confirmedLabel ? confirmedLabel : label}
    >
      <span
        className="hold-confirm-fill"
        style={{ transform: `scaleX(${progress})` }}
        aria-hidden="true"
      />
      <span className="hold-confirm-content">
        {confirmed ? confirmedIcon ?? icon : icon}
        <span>
          {confirmed && confirmedLabel
            ? confirmedLabel
            : holding
              ? holdingLabel
              : label}
        </span>
      </span>
    </motion.button>
  );
}
