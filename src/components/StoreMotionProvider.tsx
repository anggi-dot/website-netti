"use client";

import React from "react";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";

export function StoreMotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
      {children}
      <Toaster
        position="top-center"
        richColors
        closeButton
        toastOptions={{
          style: {
            fontFamily: "var(--font-sans, 'Plus Jakarta Sans', sans-serif)",
            borderRadius: "14px",
            border: "1px solid var(--netti-border)",
          },
        }}
      />
    </MotionConfig>
  );
}
