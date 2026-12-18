"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { CheckCircle, ClockCountdown, Sparkle, Storefront, Truck } from "@/components/icons/StoreIcons";
import { AnimatedEmptyState } from "@/components/AnimatedEmptyState";
import { FreeShippingProgress } from "@/components/FreeShippingProgress";
import { HoldToConfirmButton } from "@/components/HoldToConfirmButton";
import { CLAIMED_VOUCHER_KEY } from "@/components/PromoBar";
import { REFERRAL_STORAGE_KEY } from "@/components/ReferralCapture";
import { useCart } from "@/components/CartContext";
import {
  formatIdr,
  formatWeight,
  getOrderStatusLabel,
  getShippingMethodLabel,
} from "@/lib/format";
import {
  LEGAL_POLICY_VERSION,
  buildPickupOrderAddress,
  getBusinessIdentity,
  getPickupServiceLabel,
  isConfiguredBusinessValue,
} from "@/lib/legal-config";
import {
  estimateVoucherDiscount,
  type VoucherDisplayData,
} from "@/lib/voucher-display";
import { sanitizePaymentRedirectUrl } from "@/lib/url-safe";
import type {
  CreateOrderResponse,
  OrderStatus,
  ShippingMethod,
  ShippingQuoteOption,
} from "@/lib/types";

type VoucherValidationState = {
  status: "idle" | "validating" | "invalid" | "valid";
  message: string | null;
  voucher: VoucherDisplayData | null;
};

function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `req-${Date.now()}-${hex}`;
}

export default function CheckoutPage() {
  const { items, subtotal, totalWeightGrams, clearCart } = useCart();
  const biz = getBusinessIdentity();
  const pickupLocationName = biz.pickupLocationName;
  const pickupServiceLabel = getPickupServiceLabel(biz);
  const hasStoreAddress = isConfiguredBusinessValue(biz.address);

  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [notes, setNotes] = useState("");
  const [voucherCode, setVoucherCode] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(CLAIMED_VOUCHER_KEY) || "";
    } catch {
      return "";
    }
  });
  const [referralAlias, setReferralAlias] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(REFERRAL_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });
  const formRef = useRef<HTMLFormElement | null>(null);

  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>("REGULAR");
  const [quoteOptions, setQuoteOptions] = useState<ShippingQuoteOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<ShippingQuoteOption | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [quotingStep, setQuotingStep] = useState("Menghubungi kurir Biteship...");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderResult, setOrderResult] = useState<CreateOrderResponse | null>(null);

  // Explicit opt-in checkboxes (NEVER pre-checked)
  const [termsPrivacyAccepted, setTermsPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const [simulating, setSimulating] = useState(false);
  const [simMessage, setSimMessage] = useState<string | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  // Stable idempotency key per checkout attempt
  const [requestId, setRequestId] = useState<string>(() => generateRequestId());

  const shippingCost = useMemo(() => {
    if (shippingMethod === "PICKUP") return 0;
    return selectedOption?.cost ?? 0;
  }, [shippingMethod, selectedOption]);

  const [voucherState, setVoucherState] = useState<VoucherValidationState>({
    status: "idle",
    message: null,
    voucher: null,
  });

  useEffect(() => {
    const code = voucherCode.trim().toUpperCase();
    const controller = new AbortController();

    const timer = window.setTimeout(async () => {
      if (!code) {
        setVoucherState({ status: "idle", message: null, voucher: null });
        return;
      }

      if (!/^[A-Z0-9_-]{4,24}$/.test(code)) {
        setVoucherState({
          status: "invalid",
          message: "Format kode voucher 4–24 karakter huruf/angka tanpa spasi.",
          voucher: null,
        });
        return;
      }

      setVoucherState({
        status: "validating",
        message: "Memeriksa kode voucher ke Netti POS...",
        voucher: null,
      });

      try {
        const res = await fetch("/api/storefront/voucher/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, subtotal }),
          signal: controller.signal,
        });
        const json = (await res.json()) as {
          valid?: boolean;
          voucher?: VoucherDisplayData;
          message?: string;
        };

        if (controller.signal.aborted) return;

        if (!res.ok || !json.valid || !json.voucher) {
          setVoucherState({
            status: "invalid",
            message: json.message || "Kode voucher tidak valid atau belum memenuhi syarat.",
            voucher: null,
          });
          return;
        }

        setVoucherState({ status: "valid", message: null, voucher: json.voucher });
      } catch {
        if (controller.signal.aborted) return;
        setVoucherState({
          status: "invalid",
          message: "Gagal memvalidasi voucher ke Netti POS. Coba lagi atau kosongkan kode voucher.",
          voucher: null,
        });
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [voucherCode, subtotal]);

  const normalizedVoucherCode = voucherCode.trim().toUpperCase();
  const validatedVoucher =
    voucherState.status === "valid" &&
    voucherState.voucher?.code === normalizedVoucherCode
      ? voucherState.voucher
      : null;

  const estimatedVoucherDiscount = useMemo(
    () =>
      validatedVoucher
        ? estimateVoucherDiscount(validatedVoucher, subtotal, shippingCost)
        : 0,
    [validatedVoucher, subtotal, shippingCost],
  );

  const grandTotal = Math.max(0, subtotal - estimatedVoucherDiscount + shippingCost);

  const voucherFeedback = useMemo(() => {
    if (validatedVoucher) {
      return {
        tone: "ok" as const,
        text: `${validatedVoucher.code} valid — ${validatedVoucher.name}. Estimasi potongan ${formatIdr(estimatedVoucherDiscount)}; final dihitung Netti POS.`,
      };
    }

    if (voucherState.status === "validating") {
      return {
        tone: "warn" as const,
        text: voucherState.message || "Memeriksa kode voucher ke Netti POS...",
      };
    }

    if (voucherState.status === "invalid") {
      return {
        tone: "error" as const,
        text: voucherState.message || "Kode voucher tidak valid.",
      };
    }

    return null;
  }, [voucherState, estimatedVoucherDiscount, validatedVoucher]);

  // Real-time input feedback (Voucher, Mitra Referral ?ref=alias, Ongkir)

  const referralFeedback = useMemo(() => {
    const clean = referralAlias.trim().toLowerCase();
    if (!clean) return null;
    if (!/^[a-z0-9_-]{3,32}$/.test(clean)) {
      return { tone: "error" as const, text: "Alias mitra harus 3–32 huruf/angka (contoh: bunda_rina)." };
    }
    return { tone: "ok" as const, text: `Mitra ?ref=${clean} aktif — atribusi otomatis dicatat.` };
  }, [referralAlias]);

  const shippingFeedback = useMemo(() => {
    if (shippingMethod === "PICKUP") {
      return {
        tone: "ok" as const,
        text: `Ambil di Toko (Rp 0) di ${pickupLocationName} — siap diambil setelah konfirmasi POS.`,
      };
    }
    if (selectedOption) {
      return {
        tone: "ok" as const,
        text: `Layanan dipilih: ${selectedOption.serviceName} (${formatIdr(selectedOption.cost)}).`,
      };
    }
    if (address.trim().length >= 8 && city.trim().length >= 3) {
      return { tone: "info" as const, text: "Alamat siap — klik 'Cek Tarif Ongkir' untuk memilih kurir." };
    }
    return { tone: "warn" as const, text: "Lengkapi alamat & kota tujuan untuk menghitung tarif ongkir." };
  }, [shippingMethod, selectedOption, address, city, pickupLocationName]);

  function parseOptionalCoord(val: string): number | undefined {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : undefined;
  }

  async function handleFetchShippingQuote(nextMethod: ShippingMethod) {
    setShippingMethod(nextMethod);
    setErrorMsg(null);
    setSelectedOption(null);

    if (nextMethod === "PICKUP") {
      const pickupOpt: ShippingQuoteOption = {
        method: "PICKUP",
        courierCode: "STORE_PICKUP",
        serviceName: pickupServiceLabel,
        cost: 0,
        estimatedDays: "Siap diambil setelah konfirmasi POS",
      };
      setQuoteOptions([pickupOpt]);
      setSelectedOption(pickupOpt);
      return;
    }

    setQuoting(true);
    setQuotingStep("Menghubungi kurir Biteship...");
    const stepTimer = window.setTimeout(() => {
      setQuotingStep("Membandingkan tarif & estimasi tercepat...");
    }, 380);
    try {
      const res = await fetch("/api/storefront/shipping/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: nextMethod,
          totalWeightGrams: Math.max(100, totalWeightGrams),
          destinationCity: city.trim() || undefined,
          destinationPostalCode: postalCode.trim() || undefined,
          destinationAddress: address.trim() || undefined,
          destinationLatitude:
            nextMethod === "INSTANT" ? parseOptionalCoord(latitude) : undefined,
          destinationLongitude:
            nextMethod === "INSTANT" ? parseOptionalCoord(longitude) : undefined,
        }),
      });
      const json = (await res.json()) as {
        options?: ShippingQuoteOption[];
        message?: string;
      };
      if (!res.ok) {
        setQuoteOptions([]);
        setErrorMsg(json.message || "Gagal mengambil tarif pengiriman dari POS.");
        return;
      }
      const opts = json.options ?? [];
      setQuoteOptions(opts);
      setSelectedOption(opts[0] ?? null);
    } catch {
      setQuoteOptions([]);
      setErrorMsg("Koneksi ongkir terganggu. Silakan coba lagi.");
    } finally {
      window.clearTimeout(stepTimer);
      setQuoting(false);
    }
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg("Keranjang belanja kosong.");
      return;
    }
    if (!name.trim() || !whatsapp.trim()) {
      setErrorMsg("Nama lengkap dan nomor WhatsApp wajib diisi.");
      return;
    }
    if (shippingMethod !== "PICKUP" && !address.trim()) {
      setErrorMsg("Alamat lengkap wajib diisi untuk pengiriman kurir.");
      return;
    }
    if (shippingMethod !== "PICKUP" && !selectedOption) {
      setErrorMsg("Silakan hitung dan pilih layanan pengiriman terlebih dahulu.");
      return;
    }
    if (!termsPrivacyAccepted) {
      setErrorMsg(
        "Anda wajib mencentang persetujuan Syarat & Ketentuan serta Kebijakan Privasi sebelum melanjutkan pembayaran.",
      );
      return;
    }

    if (voucherCode.trim() && !validatedVoucher) {
      setErrorMsg(
        voucherState.status === "validating"
          ? "Tunggu validasi voucher selesai terlebih dahulu."
          : "Kode voucher belum valid. Perbaiki atau kosongkan kode voucher.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/storefront/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          customer: {
            name: name.trim(),
            whatsapp: whatsapp.trim(),
            address:
              shippingMethod === "PICKUP"
                ? buildPickupOrderAddress(biz)
                : address.trim(),
            city: city.trim() || undefined,
            postalCode: postalCode.trim() || undefined,
            notes: notes.trim() || undefined,
          },
          shipping: {
            method: shippingMethod,
            courierCode: selectedOption?.courierCode ?? "STORE_PICKUP",
            serviceName: selectedOption?.serviceName ?? pickupServiceLabel,
            cost: shippingCost,
            destinationLatitude:
              shippingMethod === "INSTANT" ? parseOptionalCoord(latitude) : undefined,
            destinationLongitude:
              shippingMethod === "INSTANT" ? parseOptionalCoord(longitude) : undefined,
          },
          voucherCode: validatedVoucher?.code || undefined,
          referralAlias: referralAlias.trim() || undefined,
          legalConsent: {
            termsAccepted: true,
            privacyAccepted: true,
            marketingOptIn,
            policyVersion: LEGAL_POLICY_VERSION,
          },
          items: items.map((i) => ({ skuCode: i.skuCode, qty: i.qty })),
        }),
      });

      const json = (await res.json()) as CreateOrderResponse & { message?: string };
      if (!res.ok) {
        setErrorMsg(
          json.message ||
          "Pesanan belum dapat diproses karena koneksi POS/Payment Gateway belum tersedia.",
        );
        return;
      }

      setOrderResult(json);
      clearCart();
      setRequestId(generateRequestId());
      toast.success(`Pesanan ${json.orderNo} berhasil dibuat!`, {
        description: `Total ${formatIdr(json.totalAmount)}`,
      });
      void import("canvas-confetti").then(({ default: confetti }) => {
        confetti({
          particleCount: 48,
          spread: 60,
          origin: { y: 0.65 },
          disableForReducedMotion: true,
          colors: ["#F74D8B", "#C92D64", "#FFD1E3", "#F59E0B"],
        });
      });
    } catch {
      setErrorMsg("Koneksi terputus saat membuat pesanan. Stok aman, silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSimulatePayment(action: "PAID" | "EXPIRED") {
    if (!orderResult) return;
    setSimulating(true);
    setSimError(null);
    setSimMessage(null);

    try {
      const res = await fetch("/api/storefront/payments/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNo: orderResult.orderNo,
          totalAmount: orderResult.totalAmount,
          action,
        }),
      });
      const json = (await res.json()) as { status?: OrderStatus; message?: string };
      if (!res.ok) {
        setSimError(json.message || "Gagal menjalankan simulasi webhook.");
        return;
      }
      const nextStatus = json.status ?? (action === "PAID" ? "PAID" : "EXPIRED");
      setOrderResult((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      if (action === "PAID") {
        toast.success("Pembayaran berhasil dikonfirmasi!");
        void import("canvas-confetti").then(({ default: confetti }) => {
          confetti({
            particleCount: 60,
            spread: 65,
            origin: { y: 0.6 },
            disableForReducedMotion: true,
            colors: ["#F74D8B", "#C92D64", "#10B981", "#F59E0B"],
          });
        });
      } else {
        toast.info("Simulasi kadaluarsa terkirim — stok dilepas kembali.");
      }
      setSimMessage(
        action === "PAID"
          ? "Webhook Midtrans Lunas terkirim ke Netti BOS! Stok UTM terpotong & CashBook tercatat."
          : "Webhook Midtrans Kadaluarsa terkirim ke Netti BOS! Reservasi stok telah dilepas kembali.",
      );
    } catch {
      setSimError("Gagal menghubungi endpoint simulasi sandbox.");
    } finally {
      setSimulating(false);
    }
  }

  if (orderResult) {
    return (
      <div className="container" style={{ marginTop: 24, maxWidth: 680 }}>
        <div className="panel" style={{ textAlign: "center", padding: 28 }}>
          <CheckCircle size={48} weight="fill" color="var(--netti-ok-text)" />
          <h1 style={{ margin: "12px 0 8px", fontSize: "1.45rem" }}>
            Pesanan Berhasil Dibuat
          </h1>
          <p className="footer-muted">
            Nomor Pesanan:{" "}
            <strong style={{ color: "var(--netti-text)" }}>{orderResult.orderNo}</strong>
          </p>
          <div style={{ marginTop: 8 }}>
            <span className="stock-badge ok">
              Status: {getOrderStatusLabel(orderResult.status)}
            </span>
          </div>
          <p
            style={{
              fontSize: "1.3rem",
              fontWeight: 800,
              color: "var(--netti-cta)",
              margin: "12px 0 6px",
            }}
          >
            Total Pembayaran: {formatIdr(orderResult.totalAmount)}
          </p>

          {orderResult.snapToken && (
            <p className="footer-muted" style={{ fontSize: "0.8rem" }}>
              Midtrans Snap Token: <code>{orderResult.snapToken}</code>
            </p>
          )}

          <div
            style={{
              display: "flex",
              gap: 10,
              justifyContent: "center",
              marginTop: 18,
              flexWrap: "wrap",
            }}
          >
            {(() => {
              const safePaymentUrl = sanitizePaymentRedirectUrl(orderResult.paymentUrl);
              return safePaymentUrl && orderResult.status === "PENDING_PAYMENT" ? (
                <a
                  href={safePaymentUrl}
                  className="btn btn-cta"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka Pembayaran Midtrans Snap
                </a>
              ) : null;
            })()}
            <Link
              href={`/lacak?orderNo=${encodeURIComponent(orderResult.orderNo)}`}
              className="btn btn-outline"
            >
              Lacak Pesanan (4 Digit WA)
            </Link>
          </div>

          {/* Panel Simulator Sandbox — hanya tampil saat MIDTRANS_MODE=sandbox */}
          {orderResult.sandboxMode && (
            <div
              style={{
                marginTop: 24,
                padding: 16,
                borderRadius: 14,
                background: "var(--netti-primary-subtle)",
                border: "1.5px dashed var(--netti-primary)",
                textAlign: "left",
              }}
            >
              <strong style={{ fontSize: "0.9rem", color: "var(--netti-cta)" }}>
                Mode Uji E2E Lokal (Midtrans Sandbox Simulator)
              </strong>
              <p className="footer-muted" style={{ marginTop: 4, marginBottom: 12 }}>
                Kirim webhook SHA-512 langsung ke Netti BOS untuk menguji perubahan
                status bayar, pemotongan/pelepasan stok UTM, dan halaman Lacak Pesanan.
              </p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={simulating || orderResult.status !== "PENDING_PAYMENT"}
                  onClick={() => handleSimulatePayment("PAID")}
                  className="btn btn-cta"
                  style={{ padding: "9px 16px", fontSize: "0.86rem" }}
                >
                  <CheckCircle size={16} weight="bold" />
                  <span>Simulasikan Pembayaran Lunas</span>
                </button>
                <button
                  type="button"
                  disabled={simulating || orderResult.status !== "PENDING_PAYMENT"}
                  onClick={() => handleSimulatePayment("EXPIRED")}
                  className="btn btn-outline"
                  style={{ padding: "9px 16px", fontSize: "0.86rem" }}
                >
                  <ClockCountdown size={16} weight="bold" />
                  <span>Simulasikan Kadaluarsa</span>
                </button>
              </div>

              {simMessage && (
                <div className="alert-ok" style={{ marginTop: 12 }}>
                  {simMessage}
                </div>
              )}
              {simError && (
                <div className="alert-error" style={{ marginTop: 12 }}>
                  {simError}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container" style={{ marginTop: 24 }}>
        <AnimatedEmptyState
          icon="cart"
          title="Belum Ada Produk untuk Checkout"
          description="Tambahkan produk skincare, perlengkapan mandi, atau paket bundle dari katalog terlebih dahulu sebelum melanjutkan checkout."
          actionLabel="Kembali ke Katalog"
          actionHref="/katalog"
        />
      </div>
    );
  }

  return (
    <div className="container content-fade-in" style={{ marginTop: 20 }}>
      <h1 className="section-title" style={{ fontSize: "1.45rem", marginBottom: 6 }}>
        Guest Checkout
      </h1>
      <p className="footer-muted" style={{ marginBottom: 18 }}>
        Pesan cepat tanpa wajib daftar akun. Stok akan otomatis di-reservasi dari
        Netti POS saat pesanan dibuat.
      </p>

      {errorMsg && (
        <div className="alert-error" style={{ marginBottom: 16 }}>
          {errorMsg}
        </div>
      )}

      <form ref={formRef} className="two-col" onSubmit={handleSubmitOrder}>
        <div style={{ display: "grid", gap: 16 }}>
          {/* Data Pemesan */}
          <div className="panel">
            <h2 style={{ margin: "0 0 14px", fontSize: "1.05rem" }}>1. Data Pemesan</h2>
            <div className="field">
              <label htmlFor="checkout-name">Nama Lengkap *</label>
              <input
                id="checkout-name"
                className="input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Bunda Sarah"
              />
            </div>

            <div className="field">
              <label htmlFor="checkout-wa">Nomor WhatsApp *</label>
              <input
                id="checkout-wa"
                className="input"
                required
                type="tel"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </div>

          {/* Metode Pengiriman */}
          <div className="panel">
            <h2 style={{ margin: "0 0 14px", fontSize: "1.05rem" }}>
              2. Metode Pengiriman (Biteship &amp; Store Pickup)
            </h2>
            <div className="chip-row" style={{ marginBottom: 14 }}>
              {(["REGULAR", "INSTANT", "PICKUP"] as ShippingMethod[]).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => handleFetchShippingQuote(method)}
                  className={`chip ${shippingMethod === method ? "active" : ""}`}
                  style={{ cursor: "pointer" }}
                >
                  <Truck size={15} weight="duotone" />
                  <span>{getShippingMethodLabel(method)}</span>
                </button>
              ))}
            </div>

            {shippingMethod === "PICKUP" && (
              <div className="pickup-info-card" role="status" aria-live="polite">
                <div className="pickup-info-head">
                  <Storefront size={20} weight="duotone" color="var(--netti-primary)" aria-hidden="true" />
                  <strong>Ambil di Toko (In-Store Pickup) — Rp 0</strong>
                </div>
                <p className="pickup-info-location">{pickupLocationName}</p>
                {hasStoreAddress && (
                  <p className="pickup-info-detail">Alamat: {biz.address}</p>
                )}
                <p className="pickup-info-detail">Jam pickup: {biz.pickupHours}</p>
                <p className="pickup-info-note">
                  Pesanan disiapkan setelah pembayaran dikonfirmasi. Tunggu konfirmasi Netti POS
                  sebelum mengambil pesanan.
                </p>
              </div>
            )}

            {shippingMethod !== "PICKUP" && (
              <>
                <div className="field">
                  <label htmlFor="checkout-address">Alamat Lengkap Pengiriman *</label>
                  <textarea
                    id="checkout-address"
                    className="textarea"
                    rows={3}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
                  />
                </div>
                <div className="checkout-field-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                  <div className="field">
                    <label htmlFor="checkout-city">Kota / Kecamatan</label>
                    <input
                      id="checkout-city"
                      className="input"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Kota tujuan"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="checkout-postal">Kode Pos</label>
                    <input
                      id="checkout-postal"
                      className="input"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="12345"
                    />
                  </div>
                </div>

                {shippingMethod === "INSTANT" && (
                  <div className="checkout-field-grid" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
                    <div className="field">
                      <label htmlFor="checkout-lat">Latitude Tujuan (Opsional GoSend/Grab)</label>
                      <input
                        id="checkout-lat"
                        className="input"
                        inputMode="decimal"
                        value={latitude}
                        onChange={(e) => setLatitude(e.target.value)}
                        placeholder="-6.2088"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="checkout-lng">Longitude Tujuan (Opsional GoSend/Grab)</label>
                      <input
                        id="checkout-lng"
                        className="input"
                        inputMode="decimal"
                        value={longitude}
                        onChange={(e) => setLongitude(e.target.value)}
                        placeholder="106.8456"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleFetchShippingQuote(shippingMethod)}
                  disabled={quoting}
                  className="btn btn-soft"
                  style={{ padding: "8px 16px", fontSize: "0.86rem" }}
                >
                  {quoting ? quotingStep : "Cek tarif ongkir"}
                </button>
              </>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={shippingFeedback.text}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className={`input-feedback ${shippingFeedback.tone}`}
                role="status"
                aria-live="polite"
              >
                <Truck size={14} weight="bold" />
                <span>{shippingFeedback.text}</span>
              </motion.div>
            </AnimatePresence>

            {quoteOptions.length > 0 && (
              <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
                {quoteOptions.map((opt) => (
                  <label
                    key={`${opt.courierCode}-${opt.serviceName}`}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: 12,
                      borderRadius: 12,
                      border:
                        selectedOption?.serviceName === opt.serviceName
                          ? "1.5px solid var(--netti-primary)"
                          : "1px solid var(--netti-border)",
                      background:
                        selectedOption?.serviceName === opt.serviceName
                          ? "var(--netti-primary-subtle)"
                          : "var(--netti-bg)",
                      cursor: "pointer",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <input
                        type="radio"
                        name="shippingOption"
                        checked={selectedOption?.serviceName === opt.serviceName}
                        onChange={() => setSelectedOption(opt)}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                          {opt.serviceName}
                        </div>
                        <div style={{ fontSize: "0.78rem", color: "var(--netti-text-muted)" }}>
                          {opt.estimatedDays}
                        </div>
                      </div>
                    </div>
                    <strong>{opt.cost === 0 ? "Rp 0" : formatIdr(opt.cost)}</strong>
                  </label>
                ))}
              </div>
            )}

            <div className="field" style={{ marginTop: 14, marginBottom: 0 }}>
              <label htmlFor="checkout-notes">Catatan untuk Toko (Opsional)</label>
              <input
                id="checkout-notes"
                className="input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: bungkus kado / ambil sore"
              />
            </div>
          </div>
        </div>

        {/* Ringkasan & Pembayaran */}
        <aside className="panel">
          <h2 style={{ margin: "0 0 12px", fontSize: "1.05rem" }}>Ringkasan Pesanan</h2>
          {validatedVoucher?.type === "FREE_SHIPPING" && validatedVoucher.maxSubsidyCapRp > 0 && (
            <FreeShippingProgress
              subtotal={subtotal}
              thresholdRp={validatedVoucher.minSpendRp}
              subsidyRp={validatedVoucher.maxSubsidyCapRp}
              voucherCode={validatedVoucher.code}
            />
          )}
          <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
            {items.map((item) => (
              <div key={item.skuCode} className="summary-row">
                <span className="summary-label" style={{ color: "var(--netti-text-body)" }}>
                  {item.qty}× {item.name} ({item.variantLabel})
                </span>
                <strong className="summary-amount">{formatIdr(item.price * item.qty)}</strong>
              </div>
            ))}
          </div>

          <div className="field">
            <label htmlFor="checkout-voucher">Kode Voucher (Kanal WEBSITE)</label>
            <input
              id="checkout-voucher"
              className="input"
              value={voucherCode}
              onChange={(e) => {
                setVoucherCode(e.target.value.toUpperCase());
                setVoucherState({ status: "idle", message: null, voucher: null });
              }}
              placeholder="Masukkan kode voucher resmi dari promo aktif"
            />
            <AnimatePresence mode="wait">
              {voucherFeedback && (
                <motion.div
                  key={voucherFeedback.text}
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className={`input-feedback ${voucherFeedback.tone}`}
                  role="status"
                  aria-live="polite"
                >
                  <CheckCircle size={14} weight="bold" />
                  <span>{voucherFeedback.text}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="field">
            <label htmlFor="checkout-referral">Kode Mitra Referral (?ref=alias · Opsional)</label>
            <input
              id="checkout-referral"
              className="input"
              value={referralAlias}
              onChange={(e) => {
                const v = e.target.value.trim().toLowerCase();
                setReferralAlias(v);
                try {
                  if (v) window.localStorage.setItem(REFERRAL_STORAGE_KEY, v);
                  else window.localStorage.removeItem(REFERRAL_STORAGE_KEY);
                } catch {
                  // ignore storage errors
                }
              }}
              placeholder="Otomatis terisi jika datang dari ?ref=alias"
            />
            <AnimatePresence mode="wait">
              {referralFeedback && (
                <motion.div
                  key={referralFeedback.text}
                  initial={{ opacity: 0, y: -3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className={`input-feedback ${referralFeedback.tone}`}
                  role="status"
                  aria-live="polite"
                >
                  <Sparkle size={14} weight="fill" />
                  <span>{referralFeedback.text}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div
            className="checkout-cost-breakdown"
            style={{
              borderTop: "1px solid var(--netti-border)",
              paddingTop: 12,
              display: "grid",
              gap: 8,
            }}
          >
            <div className="summary-row">
              <span className="summary-label">Total berat</span>
              <span className="summary-amount">{formatWeight(totalWeightGrams)}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Subtotal produk</span>
              <span className="summary-amount">{formatIdr(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Potongan voucher (estimasi)</span>
              <span
                className="summary-amount"
                style={{
                  color: estimatedVoucherDiscount > 0 ? "var(--netti-ok-text)" : "var(--netti-text)",
                  fontWeight: estimatedVoucherDiscount > 0 ? 700 : 400,
                }}
              >
                {estimatedVoucherDiscount > 0
                  ? `- ${formatIdr(estimatedVoucherDiscount)}`
                  : "Rp 0"}
              </span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Ongkos kirim</span>
              <span className="summary-amount">
                {shippingMethod === "PICKUP" ? "Rp 0" : formatIdr(shippingCost)}
              </span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Biaya layanan / tersembunyi</span>
              <span
                className="summary-amount"
                style={{ color: "var(--netti-ok-text)", fontWeight: 600 }}
              >
                Rp 0 (Transparan)
              </span>
            </div>
            <div className="summary-row is-total">
              <span className="summary-label">Total bayar</span>
              <span className="summary-amount">{formatIdr(grandTotal)}</span>
            </div>
          </div>

          {/* Persetujuan Legal & Marketing Opt-In (Tidak Tercentang Otomatis) */}
          <div className="consent-check-stack" style={{ marginTop: 14 }}>
            <label className="consent-check-item is-required" htmlFor="checkout-legal-consent">
              <input
                id="checkout-legal-consent"
                type="checkbox"
                checked={termsPrivacyAccepted}
                onChange={(e) => {
                  setTermsPrivacyAccepted(e.target.checked);
                  if (e.target.checked && errorMsg?.includes("Syarat & Ketentuan")) {
                    setErrorMsg(null);
                  }
                }}
                required
              />
              <span>
                Saya telah membaca dan menyetujui{" "}
                <Link
                  href="/legal/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="legal-inline-link"
                >
                  Syarat &amp; Ketentuan
                </Link>
                ,{" "}
                <Link
                  href="/legal/privacy-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="legal-inline-link"
                >
                  Kebijakan Privasi
                </Link>
                , serta{" "}
                <Link
                  href="/legal/refund-policy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="legal-inline-link"
                >
                  Kebijakan Pengiriman &amp; Retur
                </Link>
                . <strong>(Wajib)</strong>
              </span>
            </label>

            <label className="consent-check-item" htmlFor="checkout-marketing-optin">
              <input
                id="checkout-marketing-optin"
                type="checkbox"
                checked={marketingOptIn}
                onChange={(e) => setMarketingOptIn(e.target.checked)}
              />
              <span>
                Saya ingin menerima info promo, voucher, dan penawaran resmi Baby Shop by Netti
                melalui WhatsApp/Email (Opsional). Anda dapat berhenti berlangganan kapan saja di{" "}
                <Link
                  href="/legal/unsubscribe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="legal-inline-link"
                >
                  halaman Berhenti Langganan Promo
                </Link>
                .
              </span>
            </label>
          </div>

          <p className="footer-muted" style={{ marginTop: 10 }}>
            Pembayaran otomatis via Midtrans Snap (QRIS, Virtual Account,
            E-Wallet). Status lunas &amp; pemotongan stok langsung tersinkron ke
            Netti POS.
          </p>

          <HoldToConfirmButton
            disabled={submitting || !termsPrivacyAccepted}
            holdDurationMs={700}
            className="btn btn-cta"
            style={{ width: "100%", marginTop: 14 }}
            label={
              submitting
                ? "Memproses pesanan..."
                : !termsPrivacyAccepted
                  ? "Centang persetujuan untuk bayar"
                  : "Tahan: Buat pesanan & bayar"
            }
            holdingLabel="Mengunci stok & mencatat persetujuan..."
            onConfirm={() => {
              formRef.current?.requestSubmit();
            }}
          />
          <p className="footer-muted" style={{ textAlign: "center", fontSize: "0.74rem", marginTop: 6 }}>
            {!termsPrivacyAccepted
              ? "Centang persetujuan Syarat & Ketentuan dan Kebijakan Privasi di atas terlebih dahulu."
              : "Tahan tombol 0,7 detik untuk mencegah pesanan ganda tidak sengaja."}
          </p>
        </aside>
      </form>
    </div>
  );
}
