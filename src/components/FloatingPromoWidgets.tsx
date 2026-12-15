"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { StoreIcons } from "./icons/StoreIcons";
import { CLAIMED_VOUCHER_KEY } from "./PromoBar";
import { sanitizeClientHref } from "@/lib/url-safe";
import type { WebsitePopupConfig } from "@/lib/types";

const WELCOME_MODAL_SEEN_KEY = "netti_welcome_modal_seen_v1";

const DEFAULT_POPUP: WebsitePopupConfig = {
  floatingTabEnabled: true,
  floatingTabLabel: "Hemat di sini!",
  floatingTabTitle: "Promo & Voucher Aktif Bunda",
  floatingTabBody:
    "Gunakan kode voucher resmi di bawah ini atau gabung Member Bulanan Netti Club untuk harga khusus di toko & online.",
  floatingTabVoucherCode: "GRATISONGKIR",
  welcomeModalEnabled: true,
  welcomeModalBadge: "Hi, ada promo untuk Bunda!",
  welcomeModalTitle: "Voucher Belanja Pertama Khusus Akun Baru",
  welcomeModalBody:
    "Daftar akun gratis dalam 10 detik pakai No. WhatsApp untuk menyimpan wishlist, lacak pesanan otomatis, dan langsung pakai voucher NETTIWEB10.",
  welcomeModalCtaLabel: "Daftar akun & ambil voucher",
  welcomeModalCtaUrl: "/daftar",
  welcomeModalVoucherCode: "NETTIWEB10",
};

export function FloatingPromoWidgets({
  config,
}: {
  config?: WebsitePopupConfig | null;
}) {
  const pathname = usePathname();
  const cfg = config ?? DEFAULT_POPUP;

  const [panelOpen, setPanelOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const isSuppressedRoute =
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/keranjang") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/daftar");

  // Show welcome modal once per session after brief delay (only if enabled by Admin in Netti BOS)
  useEffect(() => {
    if (isSuppressedRoute || !cfg.welcomeModalEnabled) return;
    try {
      if (window.sessionStorage.getItem(WELCOME_MODAL_SEEN_KEY) === "1") return;
      if (window.localStorage.getItem("netti_customer_profile_v1")) return;
    } catch {
      return;
    }

    const timerId = window.setTimeout(() => {
      setModalOpen(true);
      try {
        window.sessionStorage.setItem(WELCOME_MODAL_SEEN_KEY, "1");
      } catch {
        // ignore storage errors
      }
    }, 2400);

    return () => window.clearTimeout(timerId);
  }, [isSuppressedRoute, cfg.welcomeModalEnabled]);

  useEffect(() => {
    if (!panelOpen && !modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanelOpen(false);
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [panelOpen, modalOpen]);

  if (isSuppressedRoute) return null;

  async function handleCopyVoucher(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    try {
      window.localStorage.setItem(CLAIMED_VOUCHER_KEY, clean);
    } catch {
      // ignore
    }
    try {
      await navigator.clipboard?.writeText(clean);
    } catch {
      // optional clipboard
    }
    setCopiedCode(clean);
    toast.success(`Voucher ${clean} disimpan!`, {
      description: "Kode otomatis siap dipakai di halaman Checkout.",
    });
    window.setTimeout(() => setCopiedCode(null), 2600);
  }

  const safeCtaHref = sanitizeClientHref(cfg.welcomeModalCtaUrl, {
    allowRelative: true,
    fallback: "/daftar",
  });

  return (
    <>
      {/* 1. Right-Edge Floating Promo Tab ("Hemat di sini!" ala Lilla) */}
      {cfg.floatingTabEnabled && (
        <div className="floating-promo-anchor">
          <button
            type="button"
            className="floating-promo-tab"
            onClick={() => setPanelOpen((v) => !v)}
            aria-expanded={panelOpen}
            aria-label={cfg.floatingTabLabel}
          >
            <StoreIcons.ChevronDown
              size={13}
              weight="bold"
              className={`floating-promo-tab-chevron ${panelOpen ? "is-open" : ""}`}
            />
            <span>{cfg.floatingTabLabel}</span>
          </button>

          <AnimatePresence>
            {panelOpen && (
              <motion.div
                className="floating-promo-popover"
                role="dialog"
                aria-label={cfg.floatingTabTitle}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              >
                <div className="floating-promo-head">
                  <strong>{cfg.floatingTabTitle}</strong>
                  <button
                    type="button"
                    onClick={() => setPanelOpen(false)}
                    aria-label="Tutup panel promo"
                    className="header-search-close"
                  >
                    <StoreIcons.Close size={15} weight="bold" />
                  </button>
                </div>
                <p className="floating-promo-body">{cfg.floatingTabBody}</p>

                {cfg.floatingTabVoucherCode && (
                  <div className="floating-voucher-box">
                    <div>
                      <span className="floating-voucher-kicker">Kode voucher</span>
                      <strong className="floating-voucher-code">{cfg.floatingTabVoucherCode}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-soft"
                      style={{ padding: "6px 12px", fontSize: "0.76rem" }}
                      onClick={() => void handleCopyVoucher(cfg.floatingTabVoucherCode)}
                    >
                      {copiedCode === cfg.floatingTabVoucherCode ? "Tersalin" : "Pakai"}
                    </button>
                  </div>
                )}

                <div className="floating-promo-links">
                  <Link
                    href="/daftar"
                    onClick={() => setPanelOpen(false)}
                    className="btn btn-cta"
                    style={{ width: "100%", fontSize: "0.82rem", padding: "9px 14px" }}
                  >
                    <span>Daftar akun gratis</span>
                    <StoreIcons.ArrowRight size={15} weight="bold" />
                  </Link>
                  <Link
                    href="/member"
                    onClick={() => setPanelOpen(false)}
                    className="btn btn-outline"
                    style={{ width: "100%", fontSize: "0.82rem", padding: "8px 14px" }}
                  >
                    <span>Lihat Member Bulanan</span>
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 2. Welcome Pop-up Modal (1x per session, ON/OFF from Netti BOS) */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            className="welcome-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <motion.div
              className="welcome-modal-card"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup pop-up promo"
                className="mobile-sheet-close welcome-modal-close"
              >
                <StoreIcons.Close size={16} weight="bold" />
              </button>

              {cfg.welcomeModalBadge && (
                <span className="welcome-modal-badge">
                  <StoreIcons.New size={14} weight="fill" />
                  <span>{cfg.welcomeModalBadge}</span>
                </span>
              )}

              <h2 id="welcome-modal-title" className="welcome-modal-title">
                {cfg.welcomeModalTitle}
              </h2>
              <p className="welcome-modal-body">{cfg.welcomeModalBody}</p>

              {cfg.welcomeModalVoucherCode && (
                <div className="floating-voucher-box" style={{ marginBottom: 16 }}>
                  <div>
                    <span className="floating-voucher-kicker">Voucher sambutan</span>
                    <strong className="floating-voucher-code">{cfg.welcomeModalVoucherCode}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-soft"
                    style={{ padding: "6px 12px", fontSize: "0.78rem" }}
                    onClick={() => void handleCopyVoucher(cfg.welcomeModalVoucherCode)}
                  >
                    {copiedCode === cfg.welcomeModalVoucherCode ? "Tersalin" : "Salin kode"}
                  </button>
                </div>
              )}

              <div className="welcome-modal-actions">
                <Link
                  href={safeCtaHref}
                  onClick={() => {
                    if (cfg.welcomeModalVoucherCode) {
                      void handleCopyVoucher(cfg.welcomeModalVoucherCode);
                    }
                    setModalOpen(false);
                  }}
                  className="btn btn-cta"
                  style={{ width: "100%" }}
                >
                  <span>{cfg.welcomeModalCtaLabel}</span>
                  <StoreIcons.ArrowRight size={16} weight="bold" />
                </Link>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="welcome-modal-dismiss"
                >
                  Mengerti, lihat-lihat dulu
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
