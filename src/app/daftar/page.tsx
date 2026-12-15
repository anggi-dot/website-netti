"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle, StoreIcons } from "@/components/icons/StoreIcons";
import { LEGAL_POLICY_VERSION } from "@/lib/legal-config";

interface RegisterResponse {
  ok?: boolean;
  userId?: string;
  policyVersion?: string;
  records?: Array<{ id: string; policyType: string; acceptedAt: string }>;
  message?: string;
}

export default function RegisterAccountPage() {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [termsPrivacyAccepted, setTermsPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RegisterResponse | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim()) {
      setErrorMsg("Silakan masukkan nama lengkap Bunda terlebih dahulu.");
      return;
    }

    if (!whatsapp.trim()) {
      setErrorMsg("Silakan masukkan nomor WhatsApp aktif untuk kemudahan lacak pesanan.");
      return;
    }

    if (!termsPrivacyAccepted) {
      setErrorMsg("Anda wajib mencentang persetujuan Syarat & Ketentuan serta Kebijakan Privasi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/legal-acceptances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REGISTER",
          name: name.trim(),
          whatsapp: whatsapp.trim(),
          termsAccepted: true,
          privacyAccepted: true,
          marketingOptIn,
          policyVersion: LEGAL_POLICY_VERSION,
        }),
      });
      const json = (await res.json()) as RegisterResponse;
      if (!res.ok) {
        setErrorMsg(json.message || "Pendaftaran belum dapat diproses.");
        return;
      }
      setResult(json);
      try {
        window.localStorage.setItem(
          "netti_customer_profile_v1",
          JSON.stringify({ name: name.trim() }),
        );
        window.localStorage.setItem("netti_claimed_voucher_v1", "NETTIWEB10");
        window.dispatchEvent(new Event("netti:profile-updated"));
      } catch {
        // ignore storage errors
      }
    } catch {
      setErrorMsg("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="legal-shell" style={{ maxWidth: 560 }}>
        <section className="legal-card" aria-labelledby="daftar-heading">
          <div className="legal-doc-header">
            <span className="legal-version-pill">
              <StoreIcons.Verified size={14} weight="fill" />
              <span>Akun gratis · selesai dalam 10 detik</span>
            </span>
            <h1 id="daftar-heading">Daftar Akun</h1>
            <p className="legal-lead">
              Buat akun gratis untuk melacak pesanan otomatis, menyimpan wishlist Bunda, dan
              mendapatkan voucher sambutan untuk pesanan pertama.
            </p>
          </div>

          {/* 3 Benefit Singkat Agar Pengunjung Tergerak Mendaftar */}
          {!result?.ok && (
            <div className="account-perks-bar" aria-label="Keuntungan membuat akun gratis">
              <div className="account-perk-item">
                <StoreIcons.Bundle size={16} weight="duotone" color="var(--netti-primary)" />
                <span>Voucher belanja pertama <strong>NETTIWEB10</strong></span>
              </div>
              <div className="account-perk-item">
                <StoreIcons.Track size={16} weight="duotone" color="var(--netti-primary)" />
                <span>Lacak status pengiriman otomatis lewat WhatsApp</span>
              </div>
              <div className="account-perk-item">
                <StoreIcons.Wishlist size={16} weight="duotone" color="var(--netti-primary)" />
                <span>Simpan wishlist &amp; alamat belanja lebih cepat</span>
              </div>
            </div>
          )}

          {result?.ok ? (
            <div className="alert-ok" style={{ padding: 18 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <CheckCircle size={22} weight="fill" />
                <strong>Akun berhasil dibuat, Hello {name.trim()}!</strong>
              </div>
              <p style={{ margin: "0 0 8px", fontSize: "0.88rem" }}>
                Voucher belanja pertama <code>NETTIWEB10</code> sudah otomatis disimpan untuk
                checkout Bunda.
              </p>
              <p style={{ margin: "0 0 14px", fontSize: "0.82rem", opacity: 0.85 }}>
                ID Referensi Akun: <code>{result.userId}</code> · Versi Kebijakan:{" "}
                <code>{result.policyVersion || LEGAL_POLICY_VERSION}</code>
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link href="/katalog" className="btn btn-cta">
                  Mulai belanja
                </Link>
                <Link href="/member" className="btn btn-outline">
                  Lihat Member Bulanan
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {errorMsg && (
                <div className="alert-error" role="alert" style={{ marginBottom: 14 }}>
                  {errorMsg}
                </div>
              )}

              <div className="field">
                <label htmlFor="reg-name">Nama Lengkap *</label>
                <input
                  id="reg-name"
                  className="input"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  autoComplete="name"
                />
              </div>

              <div className="field">
                <label htmlFor="reg-wa">Nomor WhatsApp Aktif *</label>
                <input
                  id="reg-wa"
                  className="input"
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  autoComplete="tel"
                />
              </div>

              <div className="consent-check-stack" style={{ marginTop: 14, marginBottom: 18 }}>
                <label className="consent-check-item is-required" htmlFor="reg-legal-consent">
                  <input
                    id="reg-legal-consent"
                    type="checkbox"
                    checked={termsPrivacyAccepted}
                    onChange={(e) => setTermsPrivacyAccepted(e.target.checked)}
                    required
                  />
                  <span>
                    Saya berusia minimal 18 tahun (atau telah memperoleh persetujuan orang tua/wali)
                    serta menyetujui{" "}
                    <Link href="/legal/terms" target="_blank" className="legal-inline-link">
                      Syarat &amp; Ketentuan
                    </Link>{" "}
                    dan{" "}
                    <Link
                      href="/legal/privacy-policy"
                      target="_blank"
                      className="legal-inline-link"
                    >
                      Kebijakan Privasi
                    </Link>
                    . <strong>(Wajib)</strong>
                  </span>
                </label>

                <label className="consent-check-item" htmlFor="reg-marketing-optin">
                  <input
                    id="reg-marketing-optin"
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                  />
                  <span>
                    Kirimkan info promo &amp; voucher spesial Baby Shop by Netti via WhatsApp
                    (Opsional — bisa berhenti kapan saja di{" "}
                    <Link href="/legal/unsubscribe" className="legal-inline-link">
                      halaman berhenti promo
                    </Link>
                    ).
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting || !termsPrivacyAccepted}
                className="btn btn-cta"
                style={{ width: "100%" }}
              >
                {submitting ? "Membuat akun..." : "Daftar akun gratis"}
              </button>
            </form>
          )}

          {/* Pemisahan Jelas dengan Langganan Member Bulanan */}
          <div className="account-member-bridge">
            <div>
              <strong>Ingin harga khusus member di toko &amp; online?</strong>
              <p className="footer-muted">
                Kenali paket <strong>Member Bulanan (Netti Club)</strong> dengan diskon khusus
                member &amp; poin belanja eksklusif.
              </p>
            </div>
            <Link href="/member" className="btn btn-soft">
              Lihat Member Bulanan
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
