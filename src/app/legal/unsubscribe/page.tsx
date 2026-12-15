"use client";

import React, { useState } from "react";
import { CheckCircle } from "@/components/icons/StoreIcons";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export default function LegalUnsubscribePage() {
  const [contact, setContact] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  async function handleUnsubscribe(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setDoneMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/storefront/legal-acceptances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UNSUBSCRIBE",
          contact: contact.trim(),
          reason: reason.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        setErrorMsg(json.message || "Gagal mencatat permintaan berhenti langganan.");
        return;
      }
      setDoneMsg(
        json.message ||
          "Permintaan berhenti berlangganan promo telah dicatat. Anda tidak akan menerima pesan promosi lagi.",
      );
      setContact("");
      setReason("");
    } catch {
      setErrorMsg("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LegalPageShell
      activeHref="/legal/unsubscribe"
      title="Berhenti Berlangganan Promo (Unsubscribe)"
      subtitle="Anda memiliki kendali penuh atas komunikasi pemasaran. Pencabutan persetujuan promo tidak memengaruhi notifikasi transaksi atau status pengiriman pesanan yang sedang berjalan."
    >
      <h2>1. Formulir Berhenti Langganan Instan</h2>
      <p>
        Masukkan nomor WhatsApp atau alamat email yang ingin Anda keluarkan dari daftar pesan
        promosi Baby Shop by Netti. Bukti pencabutan (<code>MARKETING_OPT_OUT</code>) akan
        tercatat secara otomatis di sistem.
      </p>

      {doneMsg && (
        <div className="alert-ok" role="status" style={{ marginBottom: 14, display: "flex", gap: 8, alignItems: "center" }}>
          <CheckCircle size={18} weight="fill" />
          <span>{doneMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="alert-error" role="alert" style={{ marginBottom: 14 }}>
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleUnsubscribe} className="unsubscribe-form">
        <div className="field">
          <label htmlFor="unsub-contact">Nomor WhatsApp atau Alamat Email *</label>
          <input
            id="unsub-contact"
            className="input"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="08xxxxxxxxxx atau email@contoh.id"
          />
        </div>

        <div className="field">
          <label htmlFor="unsub-reason">Alasan (Opsional)</label>
          <input
            id="unsub-reason"
            className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: terlalu sering menerima promo"
          />
        </div>

        <button type="submit" disabled={submitting} className="btn btn-cta">
          {submitting ? "Memproses..." : "Berhenti Berlangganan Promo"}
        </button>
      </form>

      <h2>2. Cara Alternatif Berhenti Berlangganan</h2>
      <ul>
        <li>
          <strong>Melalui WhatsApp:</strong> balas pesan promo dengan mengetik{" "}
          <code>STOP</code>.
        </li>
        <li>
          <strong>Melalui Email:</strong> klik tautan <em>Unsubscribe</em> di bagian bawah email
          promo atau kirim permintaan ke email kontak perlindungan data di bawah ini.
        </li>
      </ul>
    </LegalPageShell>
  );
}
