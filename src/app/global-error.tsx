"use client";

import React from "react";

export default function GlobalErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          background: "#F8FAFC",
          color: "#111827",
          fontFamily: "system-ui, -apple-system, sans-serif",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 20,
        }}
      >
        <div
          style={{
            maxWidth: 480,
            width: "100%",
            background: "#FFFFFF",
            border: "1px solid #E8ECF2",
            borderRadius: 16,
            padding: 24,
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: "0 0 8px", fontSize: "1.25rem" }}>
            Baby Shop by Netti — Kendala Sistem
          </h1>
          <p style={{ margin: "0 0 18px", fontSize: "0.9rem", color: "#6B7280" }}>
            Terjadi gangguan tak terduga. Silakan muat ulang halaman untuk melanjutkan belanja.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              border: "none",
              borderRadius: 10,
              background: "#BE185D",
              color: "#FFFFFF",
              padding: "10px 18px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Muat Ulang Halaman
          </button>
        </div>
      </body>
    </html>
  );
}
