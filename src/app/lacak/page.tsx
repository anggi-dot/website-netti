"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, MagnifyingGlass, Truck } from "@/components/icons/StoreIcons";
import {
  formatIdr,
  getOrderStatusLabel,
  getShippingMethodLabel,
} from "@/lib/format";
import type { OrderStatus, OrderTrackingResponse } from "@/lib/types";

const STEPPER_STEPS: Array<{ key: string; label: string }> = [
  { key: "PENDING_PAYMENT", label: "Menunggu Bayar" },
  { key: "PAID", label: "Dibayar" },
  { key: "PACKING", label: "Dipacking" },
  { key: "SHIPPED", label: "Dikirim / Siap" },
  { key: "COMPLETED", label: "Selesai" },
];

function getStepIndex(status: OrderStatus): number {
  switch (status) {
    case "PENDING_PAYMENT":
      return 0;
    case "PAID":
      return 1;
    case "PACKING":
      return 2;
    case "READY_FOR_PICKUP":
    case "SHIPPED":
      return 3;
    case "COMPLETED":
      return 4;
    default:
      return -1;
  }
}

function LacakPesananInner() {
  const searchParams = useSearchParams();
  const initialOrderNo = searchParams.get("orderNo") ?? "";

  const [orderNo, setOrderNo] = useState(initialOrderNo);
  const [phoneLast4, setPhoneLast4] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<OrderTrackingResponse | null>(null);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);

    const cleanOrder = orderNo.trim();
    const cleanDigits = phoneLast4.replace(/\D/g, "").slice(-4);
    if (!cleanOrder || cleanDigits.length !== 4) {
      setErrorMsg("Masukkan nomor pesanan dan tepat 4 digit terakhir nomor WhatsApp.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `/api/storefront/orders/${encodeURIComponent(cleanOrder)}?phoneLast4=${encodeURIComponent(cleanDigits)}`,
      );
      const json = (await res.json()) as OrderTrackingResponse & { message?: string };
      if (!res.ok) {
        setErrorMsg(json.message || "Pesanan tidak ditemukan atau verifikasi tidak cocok.");
        return;
      }
      setResult(json);
    } catch {
      setErrorMsg("Gagal terhubung ke server pelacakan pesanan.");
    } finally {
      setLoading(false);
    }
  }

  const currentStep = result ? getStepIndex(result.status) : -1;

  return (
    <div className="container" style={{ marginTop: 22, maxWidth: 720 }}>
      <h1 className="section-title" style={{ fontSize: "1.45rem", marginBottom: 6 }}>
        Lacak Status Pesanan
      </h1>
      <p className="footer-muted" style={{ marginBottom: 18 }}>
        Masukkan nomor pesanan dan 4 digit terakhir nomor WhatsApp pemesan untuk
        menjaga privasi data pengiriman Anda.
      </p>

      <form className="panel" onSubmit={handleTrack}>
        <div className="field">
          <label htmlFor="track-order">Nomor Pesanan</label>
          <input
            id="track-order"
            className="input"
            required
            value={orderNo}
            onChange={(e) => setOrderNo(e.target.value)}
            placeholder="Contoh: SO-WEB-20261125-0001"
          />
        </div>

        <div className="field">
          <label htmlFor="track-digits">4 Digit Terakhir Nomor WhatsApp</label>
          <input
            id="track-digits"
            className="input"
            required
            maxLength={4}
            inputMode="numeric"
            value={phoneLast4}
            onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="Contoh: 4821"
          />
        </div>

        <button type="submit" disabled={loading} className="btn btn-cta" style={{ width: "100%" }}>
          <MagnifyingGlass size={18} weight="bold" />
          <span>{loading ? "Mencari pesanan..." : "Cek status pesanan"}</span>
        </button>
      </form>

      {!result && !errorMsg && (
        <div className="panel" style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <p className="footer-muted" style={{ margin: 0 }}>
            Belum memiliki pesanan aktif? Jelajahi koleksi perlengkapan bayi resmi kami.
          </p>
          <Link href="/katalog" className="btn btn-outline" style={{ padding: "8px 16px", fontSize: "0.84rem" }}>
            Belanja di katalog
          </Link>
        </div>
      )}

      {errorMsg && (
        <div className="alert-error" style={{ marginTop: 16 }}>
          <div>{errorMsg}</div>
          <div style={{ marginTop: 10 }}>
            <Link href="/katalog" className="legal-inline-link">
              Kembali belanja di katalog →
            </Link>
          </div>
        </div>
      )}

      {result && (
        <div className="panel" style={{ marginTop: 18 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div className="product-brand">Nomor Pesanan</div>
              <strong style={{ fontSize: "1.1rem" }}>{result.orderNo}</strong>
            </div>
            <span
              className={`stock-badge ${result.status === "CANCELLED" || result.status === "EXPIRED"
                ? "out"
                : "ok"
                }`}
            >
              <Truck size={14} weight="bold" style={{ marginRight: 4 }} />
              {getOrderStatusLabel(result.status)}
            </span>
          </div>

          {/* Stepper Status Pesanan */}
          {currentStep >= 0 ? (
            <div className="stepper" aria-label="Tahapan status pesanan">
              {STEPPER_STEPS.map((step, idx) => {
                const isDone = idx < currentStep;
                const isCurrent = idx === currentStep;
                return (
                  <div
                    key={step.key}
                    className={`step-node ${isDone ? "done" : isCurrent ? "current" : ""}`}
                  >
                    <span className="step-circle">
                      {isDone ? <Check size={14} weight="bold" /> : idx + 1}
                    </span>
                    <span>{step.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="alert-error" style={{ margin: "14px 0" }}>
              Pesanan berstatus: {getOrderStatusLabel(result.status)}. Reservasi stok
              telah dikembalikan secara otomatis ke POS.
            </div>
          )}

          <div style={{ marginTop: 10, display: "grid", gap: 6, fontSize: "0.9rem" }}>
            <div>
              <strong>Metode Kirim:</strong> {getShippingMethodLabel(result.shippingMethod)}
            </div>
            {result.courierName && (
              <div>
                <strong>Kurir:</strong> {result.courierName}
              </div>
            )}
            {result.trackingNumber && (
              <div>
                <strong>Nomor Resi:</strong> {result.trackingNumber}
              </div>
            )}
            <div>
              <strong>Total Pesanan:</strong>{" "}
              <span style={{ color: "#1F2937", fontWeight: 800 }}>
                {formatIdr(result.totalAmount)}
              </span>
            </div>
          </div>

          {result.items.length > 0 && (
            <div style={{ marginTop: 16, paddingTop: 12, borderTop: "1px solid var(--netti-border)" }}>
              <strong style={{ fontSize: "0.9rem" }}>Daftar item</strong>
              <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
                {result.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="summary-row">
                    <span className="summary-label" style={{ color: "var(--netti-text-body)" }}>
                      {item.qty}× {item.name}
                      {item.variantLabel ? ` (${item.variantLabel})` : ""}
                    </span>
                    <span className="summary-amount" style={{ fontWeight: 700 }}>
                      {formatIdr(item.unitPrice * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function LacakPesananPage() {
  return (
    <Suspense fallback={<div className="container" style={{ marginTop: 24 }}>Memuat pelacakan pesanan...</div>}>
      <LacakPesananInner />
    </Suspense>
  );
}
