"use client";

import React from "react";
import { useConsent } from "./ConsentBanner";

export function CookieSettingsButton({
  className = "footer-cookie-btn",
  label = "Pengaturan Cookie",
}: {
  className?: string;
  label?: string;
}) {
  const { openSettingsModal } = useConsent();

  return (
    <button type="button" onClick={openSettingsModal} className={className}>
      {label}
    </button>
  );
}
