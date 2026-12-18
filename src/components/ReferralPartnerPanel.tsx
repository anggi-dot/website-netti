"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Check, CheckCircle, ClockCountdown, Sparkle } from "./icons/StoreIcons";
import {
  buildReferralLink,
  isValidReferralAlias,
  sanitizeReferralAlias,
} from "@/lib/referral-links";

export function ReferralPartnerPanel() {
  const [aliasInput, setAliasInput] = useState("");
  const [copied, setCopied] = useState(false);

  const alias = useMemo(() => sanitizeReferralAlias(aliasInput), [aliasInput]);
  const valid = isValidReferralAlias(alias);
  const referralLink = useMemo(() => buildReferralLink(alias), [alias]);
  const showFormatError = alias.length > 0 && !valid;

  async function handleCopy() {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast.success("Tautan referral disalin", {
        description: referralLink,
        duration: 2400,
      });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Gagal menyalin otomatis. Salin tautan dari kolom di atas ya, Bunda.");
    }
  }

  return (
    <div className="referral-partner-layout">
      <section className="panel referral-generator-panel" aria-labelledby="referral-generator-heading">
        <span className="cms-eyebrow">
          <Sparkle size={14} weight="fill" />
          <span>Mitra Referral · Kanal Website</span>
        </span>
        <h2 id="referral-generator-heading" className="section-title" style={{ fontSize: "1.2rem", marginTop: 8 }}>
          Buat tautan referral Bunda
        </h2>
        <p className="footer-muted" style={{ marginTop: 6 }}>
          Buat alias unik, lalu bagikan tautan <code>https://netti.id/?ref=alias</code> ke komunitas
          Bunda. Alias hanya boleh berisi huruf kecil, angka, underscore, atau tanda hubung
          (3–32 karakter).
        </p>

        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="referral-alias">Alias mitra</label>
          <input
            id="referral-alias"
            className="input"
            value={aliasInput}
            onChange={(event) => setAliasInput(sanitizeReferralAlias(event.target.value))}
            placeholder="contoh: bunda_rina"
            autoComplete="off"
            maxLength={32}
            spellCheck={false}
            aria-describedby="referral-alias-help"
            aria-invalid={showFormatError}
          />
          <span id="referral-alias-help" className="footer-muted" style={{ fontSize: "0.78rem" }}>
            {showFormatError
              ? "Alias minimal 3 karakter dan hanya boleh huruf kecil, angka, _ atau -."
              : "Huruf besar otomatis diubah menjadi huruf kecil; karakter lain dibuang."}
          </span>
        </div>

        <div className="field">
          <label htmlFor="referral-link">Tautan referral Bunda</label>
          <div className="referral-link-row">
            <input
              id="referral-link"
              className="input referral-link-input"
              readOnly
              value={referralLink ?? ""}
              placeholder="Tautan muncul setelah alias valid"
            />
            <button
              type="button"
              className="btn btn-cta referral-copy-btn"
              onClick={handleCopy}
              disabled={!referralLink}
              style={{ minHeight: 44, minWidth: 44 }}
            >
              {copied ? <Check size={16} weight="bold" /> : <CheckCircle size={16} weight="bold" />}
              <span>{copied ? "Tersalin" : "Salin tautan"}</span>
            </button>
          </div>
          <span className="footer-muted" style={{ fontSize: "0.78rem" }}>
            Tautan memakai domain resmi netti.id dan alias yang sudah disaring aman.
          </span>
        </div>

        <div className="referral-contract-note">
          <strong>Belum tersedia: ringkasan klik, konversi, dan saldo komisi.</strong>
          <p>
            Website belum menampilkan angka apa pun karena endpoint BOS untuk laporan mitra belum
            tersedia. Setelah endpoint itu aktif, ringkasan akan muncul di halaman ini tanpa angka
            fiktif.
          </p>
          <Link href="/member" className="referral-inline-link">
            <span>Kembali ke halaman Member</span>
            <ArrowRight size={14} weight="bold" />
          </Link>
        </div>
      </section>

      <section className="panel referral-status-panel" aria-labelledby="referral-status-heading">
        <span className="cms-eyebrow">
          <ClockCountdown size={14} weight="bold" />
          <span>Status Program Mitra</span>
        </span>
        <h2 id="referral-status-heading" className="section-title" style={{ fontSize: "1.2rem", marginTop: 8 }}>
          Ringkasan kinerja mitra
        </h2>
        <p className="footer-muted" style={{ marginTop: 6 }}>
          Menunggu endpoint BOS untuk data klik, konversi, dan saldo komisi.
        </p>

        <div className="referral-metric-grid" role="status" aria-live="polite">
          <div className="referral-metric-card">
            <span className="referral-metric-label">Klik tautan</span>
            <strong className="referral-metric-value" style={{ fontVariantNumeric: "tabular-nums" }}>—</strong>
            <span className="referral-metric-note">Belum tersedia</span>
          </div>
          <div className="referral-metric-card">
            <span className="referral-metric-label">Konversi</span>
            <strong className="referral-metric-value" style={{ fontVariantNumeric: "tabular-nums" }}>—</strong>
            <span className="referral-metric-note">Belum tersedia</span>
          </div>
          <div className="referral-metric-card">
            <span className="referral-metric-label">Saldo komisi</span>
            <strong className="referral-metric-value" style={{ fontVariantNumeric: "tabular-nums" }}>—</strong>
            <span className="referral-metric-note">Belum tersedia</span>
          </div>
        </div>

        <p className="referral-contract-note" style={{ marginTop: 14 }}>
          Komisi dan pencairan tetap dihitung oleh Netti BOS; website tidak pernah membuat saldo
          atau nominal komisi di sisi klien.
        </p>
      </section>
    </div>
  );
}
