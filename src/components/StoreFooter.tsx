"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CaretDown, Sparkle } from "./icons/StoreIcons";
import { getBusinessIdentity, isConfiguredBusinessValue } from "@/lib/legal-config";
import { CookieSettingsButton } from "./CookieSettingsButton";

const PAYMENT_METHODS = [
  "QRIS",
  "BCA",
  "Mandiri",
  "BNI",
  "BRI",
  "GoPay",
  "OVO",
  "ShopeePay",
  "DANA",
  "Transfer Bank",
];


/** Crisp decorative-functional QR badge linking to WhatsApp CS / mobile shopping */
function QuickQrGraphic() {
  return (
    <svg
      width="84"
      height="84"
      viewBox="0 0 29 29"
      fill="none"
      aria-hidden="true"
      className="footer-qr-svg"
    >
      <rect width="29" height="29" rx="2" fill="#FFFFFF" />
      <rect x="2" y="2" width="7" height="7" rx="1" stroke="#0F172A" strokeWidth="1.8" />
      <rect x="4.5" y="4.5" width="2" height="2" fill="#DB2777" />
      <rect x="20" y="2" width="7" height="7" rx="1" stroke="#0F172A" strokeWidth="1.8" />
      <rect x="22.5" y="4.5" width="2" height="2" fill="#DB2777" />
      <rect x="2" y="20" width="7" height="7" rx="1" stroke="#0F172A" strokeWidth="1.8" />
      <rect x="4.5" y="22.5" width="2" height="2" fill="#DB2777" />
      <path
        d="M12 3h2v2h-2V3zm4 0h2v4h-2V3zm-4 4h2v2h-2V7zm0 4h4v2h-4v-2zm6 0h3v2h-3v-2zm-15 2h2v3H3v-3zm4 0h3v2H7v-2zm4 2h2v4h-2v-4zm4 0h2v2h-2v-2zm4 0h4v2h-4v-2zm-12 4h2v2H7v-2zm6 2h3v2h-3v-2zm5 0h2v4h-2v-4zm4-2h3v2h-3v-2zm-10 4h2v3h-2v-3zm8 2h5v2h-5v-2z"
        fill="#0F172A"
      />
    </svg>
  );
}

export function StoreFooter() {
  const biz = getBusinessIdentity();
  const [openSection, setOpenSection] = useState<"info" | "pay" | "care" | null>(null);

  const hasAddress = isConfiguredBusinessValue(biz.address);
  const cleanWhatsapp = biz.whatsappDisplay.replace(/\s*\([^)]*NEXT_PUBLIC_[^)]*\)/gi, "").trim();

  const toggle = (key: "info" | "pay" | "care") => {
    setOpenSection((curr) => (curr === key ? null : key));
  };

  return (
    <footer className="store-footer store-footer-lilla" aria-label="Informasi resmi dan layanan Baby Shop by Netti">
      <div className="container footer-lilla-grid">
        {/* Kolom 1: Informasi (Accordion di HP, Terbuka di Desktop) */}
        <div className={`footer-section ${openSection === "info" ? "is-open" : ""}`}>
          <button
            type="button"
            className="footer-accordion-btn"
            onClick={() => toggle("info")}
            aria-expanded={openSection === "info"}
          >
            <span>Informasi</span>
            <CaretDown size={15} weight="bold" className="footer-accordion-caret" />
          </button>
          <strong className="footer-col-heading">Informasi</strong>
          <div className="footer-section-body">
            <nav className="footer-lilla-links" aria-label="Tautan informasi toko">
              <Link href="/tentang-kami">Tentang kami</Link>
              <Link href="/kontak">Hubungi kami</Link>
              <Link href="/legal/terms">Syarat &amp; ketentuan</Link>
              <Link href="/legal/privacy-policy">Kebijakan privasi</Link>
              <Link href="/legal/refund-policy">Pengiriman &amp; retur</Link>
              <Link href="/daftar">Daftar akun gratis</Link>
              <Link href="/member">Member bulanan</Link>
              <Link href="/mitra-referral">Mitra referral</Link>
              <Link href="/lacak">Lacak pesanan</Link>
            </nav>
          </div>
        </div>

        {/* Kolom 2: Metode Pembayaran (Ala Lilla) */}
        <div className={`footer-section ${openSection === "pay" ? "is-open" : ""}`}>
          <button
            type="button"
            className="footer-accordion-btn"
            onClick={() => toggle("pay")}
            aria-expanded={openSection === "pay"}
          >
            <span>Metode pembayaran</span>
            <CaretDown size={15} weight="bold" className="footer-accordion-caret" />
          </button>
          <strong className="footer-col-heading">Metode pembayaran</strong>
          <div className="footer-section-body">
            <div className="footer-pay-grid" aria-label="Metode pembayaran yang diterima">
              {PAYMENT_METHODS.map((pm) => (
                <span key={pm} className="footer-pay-pill">
                  {pm}
                </span>
              ))}
            </div>
            <p className="footer-muted" style={{ marginTop: 10, fontSize: "0.78rem" }}>
              Pembayaran aman &amp; otomatis terverifikasi. Tersedia juga ambil langsung di toko tanpa ongkir.
            </p>
          </div>
        </div>

        {/* Kolom 3: Layanan Bunda / Customer Care */}
        <div className={`footer-section ${openSection === "care" ? "is-open" : ""}`}>
          <button
            type="button"
            className="footer-accordion-btn"
            onClick={() => toggle("care")}
            aria-expanded={openSection === "care"}
          >
            <span>Layanan Bunda</span>
            <CaretDown size={15} weight="bold" className="footer-accordion-caret" />
          </button>
          <strong className="footer-col-heading">Layanan Bunda</strong>
          <div className="footer-section-body">
            <div className="footer-care-stack">
              {cleanWhatsapp && (
                <div>
                  <span className="footer-care-label">WhatsApp</span>
                  <a
                    href={biz.whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="footer-care-value legal-inline-link"
                  >
                    {cleanWhatsapp}
                  </a>
                </div>
              )}
              <div>
                <span className="footer-care-label">Email</span>
                <a href={`mailto:${biz.supportEmail}`} className="footer-care-value legal-inline-link">
                  {biz.supportEmail}
                </a>
              </div>
              <div>
                <span className="footer-care-label">Jam operasional toko</span>
                <span className="footer-care-value">{biz.storeHours}</span>
                <span className="footer-muted" style={{ display: "block", fontSize: "0.76rem" }}>
                  {biz.instantCutoff} · Ambil di toko gratis
                </span>
              </div>
              <div>
                <span className="footer-care-label">Lokasi pickup</span>
                <span className="footer-care-value">{biz.pickupLocationName}</span>
                {hasAddress && (
                  <span className="footer-muted" style={{ display: "block", fontSize: "0.76rem" }}>
                    {biz.address}
                  </span>
                )}
                <span className="footer-muted" style={{ display: "block", fontSize: "0.76rem" }}>
                  Jam pickup: {biz.pickupHours} · Rp 0
                </span>
              </div>
              <div style={{ marginTop: 6 }}>
                <CookieSettingsButton />
              </div>
            </div>
          </div>
        </div>

        {/* Kolom 4: QR Chat WhatsApp & Akses Cepat Member Bulanan (Pengganti Slot Download App Lilla) */}
        <div className="footer-qr-col">
          <div className="footer-qr-card">
            <a
              href={biz.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-qr-box"
              aria-label="Chat WhatsApp Baby Shop by Netti"
            >
              <span className="footer-qr-kicker">CHAT &amp; BELANJA</span>
              <QuickQrGraphic />
            </a>
            <div className="footer-qr-copy">
              <Image
                src="/brand/netti-logo-rect.png"
                alt={biz.brandName}
                width={697}
                height={362}
                loading="lazy"
                sizes="150px"
                className="footer-brand-logo"
              />
              <strong className="footer-qr-title">Belanja Cepat &amp; Member Bulanan</strong>
              <p className="footer-muted" style={{ fontSize: "0.78rem", marginTop: 4 }}>
                Tanya stok lewat WhatsApp atau gabung Netti Club untuk harga khusus di toko &amp; online.
              </p>
              <Link
                href="/member"
                className="btn btn-soft"
                style={{ marginTop: 10, padding: "7px 14px", fontSize: "0.78rem" }}
              >
                <Sparkle size={14} weight="fill" />
                <span>Netti Club</span>
                <ArrowRight size={13} weight="bold" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar ala Lilla: Copyright di Kiri + Pill "Ikuti kami" di Kanan Bawah */}
      <div className="footer-lilla-bottom">
        <div className="container footer-lilla-bottom-inner">
          <span className="footer-copyright">
            © {new Date().getFullYear()} {biz.brandName}. Caring for Every Step.
          </span>

          <div className="footer-social-pill" aria-label="Ikuti media sosial Baby Shop by Netti">
            <span>Ikuti kami</span>
            <a href={biz.whatsappLink} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              WA
            </a>
            <Link href="/kontak" aria-label="Instagram">
              IG
            </Link>
            <Link href="/kontak" aria-label="TikTok">
              TT
            </Link>
            <Link href="/katalog" aria-label="Toko Online">
              Shop
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
