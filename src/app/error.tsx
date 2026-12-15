"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function StorefrontErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void fetch("/api/storefront/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        area: "app_error_boundary",
        message: error.message || "Terjadi kesalahan tampilan storefront.",
        digest: error.digest,
        pathname: typeof window !== "undefined" ? window.location.pathname : undefined,
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <div className="container" style={{ marginTop: 32, maxWidth: 560 }}>
      <section className="panel" style={{ textAlign: "center", padding: 28 }} role="alert">
        <span className="legal-version-pill">Kendala Sementara · netti.id</span>
        <h1 style={{ margin: "12px 0 8px", fontSize: "1.35rem", color: "var(--netti-text)" }}>
          Halaman Sedang Mengalami Gangguan
        </h1>
        <p className="footer-muted" style={{ marginBottom: 18 }}>
          Keranjang belanja Anda tetap aman tersimpan. Tim kami telah menerima laporan kendala
          otomatis tanpa data sensitif Anda.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" onClick={reset} className="btn btn-cta">
            Coba Muat Ulang
          </button>
          <Link href="/" className="btn btn-outline">
            Kembali ke Beranda
          </Link>
        </div>
      </section>
    </div>
  );
}
