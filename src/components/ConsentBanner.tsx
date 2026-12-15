"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { StoreIcons } from "@/components/icons/StoreIcons";
import {
  acceptAllConsent,
  CONSENT_POLICY_VERSION,
  DEFAULT_CONSENT_PREFERENCES,
  getConsentPreferences,
  revokeOptionalConsent,
  saveConsentPreferences,
  subscribeConsentChange,
  type ConsentPreferences,
} from "@/lib/consent-gate";

interface ConsentContextValue {
  preferences: ConsentPreferences;
  hydrated: boolean;
  isModalOpen: boolean;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
  acceptAll: () => void;
  rejectOptional: () => void;
  saveCustom: (analytics: boolean, marketing: boolean) => void;
}

const ConsentContext = createContext<ConsentContextValue | null>(null);

const NOOP_SUBSCRIBE = () => () => {};

let cachedPrefsKey = "";
let cachedPrefsSnapshot: ConsentPreferences = DEFAULT_CONSENT_PREFERENCES;

function getClientConsentSnapshot(): ConsentPreferences {
  const next = getConsentPreferences();
  const key = `${next.decided}|${next.analytics}|${next.marketing}|${next.updatedAt ?? ""}|${next.policyVersion}`;
  if (key !== cachedPrefsKey) {
    cachedPrefsKey = key;
    cachedPrefsSnapshot = next;
  }
  return cachedPrefsSnapshot;
}

function getServerConsentSnapshot(): ConsentPreferences {
  return DEFAULT_CONSENT_PREFERENCES;
}

export function useConsent(): ConsentContextValue {
  const ctx = useContext(ConsentContext);
  if (!ctx) {
    return {
      preferences: DEFAULT_CONSENT_PREFERENCES,
      hydrated: false,
      isModalOpen: false,
      openSettingsModal: () => {},
      closeSettingsModal: () => {},
      acceptAll: () => {},
      rejectOptional: () => {},
      saveCustom: () => {},
    };
  }
  return ctx;
}

function formatConsentTimestamp(iso: string | null): string {
  if (!iso) return "Belum disimpan";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Belum disimpan";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ConsentProvider({ children }: { children: React.ReactNode }) {
  const hydrated = useSyncExternalStore(
    NOOP_SUBSCRIBE,
    () => true,
    () => false,
  );
  const preferences = useSyncExternalStore(
    subscribeConsentChange,
    getClientConsentSnapshot,
    getServerConsentSnapshot,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsModalOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen]);

  const value: ConsentContextValue = {
    preferences,
    hydrated,
    isModalOpen,
    openSettingsModal: () => setIsModalOpen(true),
    closeSettingsModal: () => setIsModalOpen(false),
    acceptAll: () => {
      acceptAllConsent();
      setIsModalOpen(false);
    },
    rejectOptional: () => {
      revokeOptionalConsent();
      setIsModalOpen(false);
    },
    saveCustom: (analytics, marketing) => {
      saveConsentPreferences({ analytics, marketing });
      setIsModalOpen(false);
    },
  };

  return (
    <ConsentContext.Provider value={value}>
      {children}
      <ConsentBanner />
      <ConsentPreferencesModal />
    </ConsentContext.Provider>
  );
}

export function ConsentBanner() {
  const pathname = usePathname();
  const { preferences, hydrated, isModalOpen, openSettingsModal, acceptAll, rejectOptional } =
    useConsent();

  const isAdminRoute = pathname?.startsWith("/admin");
  const isCheckoutRoute =
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/produk/") ||
    pathname?.startsWith("/daftar");
  const shouldShow = hydrated && !preferences.decided && !isModalOpen && !isAdminRoute;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.aside
          role="region"
          aria-label="Persetujuan cookie dan privasi"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className={`consent-banner ${isCheckoutRoute ? "is-checkout-safe" : ""}`}
        >
          <div className="consent-banner-inner">
            <div className="consent-banner-copy">
              <div className="consent-banner-title">
                <StoreIcons.Verified size={16} weight="fill" color="var(--netti-cta)" />
                <strong>Privasi &amp; Preferensi Cookie</strong>
              </div>
              <p>
                Kami memakai cookie <strong>esensial</strong> agar keranjang &amp; checkout
                berjalan aman. Cookie analitik &amp; pemasaran diblokir sampai Anda menyetujuinya.{" "}
                <Link href="/legal/privacy-policy" className="legal-inline-link">
                  Kebijakan Privasi
                </Link>
              </p>
            </div>

            <div className="consent-banner-actions">
              <button
                type="button"
                onClick={rejectOptional}
                className="btn btn-outline consent-btn-sm"
              >
                Hanya esensial
              </button>
              <button
                type="button"
                onClick={openSettingsModal}
                className="btn btn-soft consent-btn-sm"
              >
                Atur preferensi
              </button>
              <button
                type="button"
                onClick={acceptAll}
                className="btn btn-cta consent-btn-sm"
              >
                Setujui semua
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function ConsentModalContent({
  preferences,
  closeSettingsModal,
  saveCustom,
  rejectOptional,
  acceptAll,
}: {
  preferences: ConsentPreferences;
  closeSettingsModal: () => void;
  saveCustom: (analytics: boolean, marketing: boolean) => void;
  rejectOptional: () => void;
  acceptAll: () => void;
}) {
  const [analyticsDraft, setAnalyticsDraft] = useState(preferences.analytics);
  const [marketingDraft, setMarketingDraft] = useState(preferences.marketing);

  return (
    <motion.div
      className="consent-modal-card"
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
    >
      <div className="consent-modal-head">
        <div>
          <h2 id="consent-modal-title">Pengaturan Preferensi Cookie</h2>
          <p className="footer-muted">
            Versi Kebijakan: <strong>{CONSENT_POLICY_VERSION}</strong> · Terakhir disimpan:{" "}
            <span style={{ fontVariantNumeric: "tabular-nums" }}>
              {formatConsentTimestamp(preferences.updatedAt)}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={closeSettingsModal}
          className="mobile-sheet-close"
          aria-label="Tutup pengaturan cookie"
        >
          <StoreIcons.Close size={18} weight="bold" />
        </button>
      </div>

      <div className="consent-category-list">
        <div className="consent-category-item">
          <div>
            <strong>Cookie Esensial (Wajib)</strong>
            <p>
              Diperlukan untuk keranjang belanja, proses checkout, keamanan sesi, dan proteksi
              anti-penyalahgunaan. Selalu aktif.
            </p>
          </div>
          <span className="consent-locked-pill" aria-label="Selalu aktif">
            Selalu Aktif
          </span>
        </div>

        <div className="consent-category-item">
          <div>
            <strong id="consent-label-analytics">Analitik &amp; Performa</strong>
            <p>
              Membantu kami mengukur kecepatan halaman dan perbaikan tata letak toko tanpa menjual
              data pribadi Anda. Default: Nonaktif.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={analyticsDraft}
            aria-labelledby="consent-label-analytics"
            onClick={() => setAnalyticsDraft((v) => !v)}
            className={`consent-switch ${analyticsDraft ? "is-on" : ""}`}
          >
            <span className="consent-switch-thumb" />
          </button>
        </div>

        <div className="consent-category-item">
          <div>
            <strong id="consent-label-marketing">Pemasaran &amp; Pixel Iklan</strong>
            <p>
              Digunakan hanya untuk mengukur efektivitas kampanye promo dan rekomendasi penawaran
              yang relevan. Default: Nonaktif.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={marketingDraft}
            aria-labelledby="consent-label-marketing"
            onClick={() => setMarketingDraft((v) => !v)}
            className={`consent-switch ${marketingDraft ? "is-on" : ""}`}
          >
            <span className="consent-switch-thumb" />
          </button>
        </div>
      </div>

      <div className="consent-modal-footer">
        <button
          type="button"
          onClick={rejectOptional}
          className="btn btn-outline consent-btn-sm"
        >
          Cabut persetujuan opsional
        </button>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => saveCustom(analyticsDraft, marketingDraft)}
            className="btn btn-soft consent-btn-sm"
          >
            Simpan pilihan
          </button>
          <button type="button" onClick={acceptAll} className="btn btn-cta consent-btn-sm">
            Setujui semua
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function ConsentPreferencesModal() {
  const { preferences, isModalOpen, closeSettingsModal, saveCustom, rejectOptional, acceptAll } =
    useConsent();

  return (
    <AnimatePresence>
      {isModalOpen && (
        <motion.div
          className="consent-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="consent-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSettingsModal();
          }}
        >
          <ConsentModalContent
            preferences={preferences}
            closeSettingsModal={closeSettingsModal}
            saveCustom={saveCustom}
            rejectOptional={rejectOptional}
            acceptAll={acceptAll}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
