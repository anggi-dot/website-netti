"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "@/components/icons/StoreIcons";
import { resolveSafeInternalRedirect } from "@/lib/url-safe";

export function AdminLoginClient({
  safeNext,
  rejectedExternalNotice,
}: {
  safeNext: string;
  rejectedExternalNotice: boolean;
}) {
  const router = useRouter();
  const [secret, setSecret] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secret,
          next: resolveSafeInternalRedirect(safeNext, "/admin/website/banners"),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; redirectTo?: string; message?: string };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.message || "Gagal masuk ke CMS admin.");
        return;
      }
      const target = resolveSafeInternalRedirect(
        json.redirectTo ?? safeNext,
        "/admin/website/banners",
      );
      router.replace(target);
      router.refresh();
    } catch {
      setErrorMsg("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="legal-shell" style={{ maxWidth: 480, marginTop: 32 }}>
        <section className="legal-card" aria-labelledby="admin-login-heading">
          <div className="legal-doc-header">
            <span className="legal-version-pill">
              <ShieldCheck size={14} weight="fill" aria-hidden="true" />
              <span>Area Admin Terlindungi · netti.id</span>
            </span>
            <h1 id="admin-login-heading" style={{ marginTop: 8 }}>
              Masuk CMS Admin Website
            </h1>
            <p className="legal-lead">
              Masukkan kunci akses admin untuk mengelola banner dan konten storefront Baby Shop by Netti.
            </p>
          </div>

          {rejectedExternalNotice && (
            <div className="alert-error" role="status" style={{ marginBottom: 14 }}>
              Parameter tujuan pengalihan eksternal ditolak demi keamanan. Anda akan diarahkan ke
              halaman CMS internal.
            </div>
          )}

          {errorMsg && (
            <div className="alert-error" role="alert" style={{ marginBottom: 14 }}>
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="admin-secret-input">Kunci Akses Admin *</label>
              <input
                id="admin-secret-input"
                type="password"
                autoComplete="current-password"
                required
                className="input"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="Masukkan WEBSITE_ADMIN_API_SECRET"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !secret.trim()}
              className="btn btn-cta"
              style={{ width: "100%", marginTop: 8 }}
            >
              {submitting ? "Memverifikasi Sesi..." : "Masuk ke CMS Banner"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
