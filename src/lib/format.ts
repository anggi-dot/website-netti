import type { OrderStatus, ShippingMethod, StockStatus } from "./types";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatIdr(amount: number): string {
  return idrFormatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatWeight(grams: number): string {
  if (!Number.isFinite(grams) || grams <= 0) return "-";
  if (grams >= 1000) {
    const kg = grams / 1000;
    return `${kg.toFixed(kg % 1 === 0 ? 0 : 2)} kg`;
  }
  return `${Math.round(grams)} gr`;
}

export function getStockBadge(status: StockStatus, qty?: number): {
  label: string;
  tone: "ok" | "warn" | "out";
} {
  if (status === "OUT_OF_STOCK" || qty === 0) {
    return { label: "Stok Habis", tone: "out" };
  }
  if (status === "LIMITED") {
    return {
      label: typeof qty === "number" && qty > 0 ? `Stok Terbatas (${qty})` : "Stok Terbatas",
      tone: "warn",
    };
  }
  return { label: "Tersedia", tone: "ok" };
}

export function getShippingMethodLabel(method: ShippingMethod): string {
  switch (method) {
    case "REGULAR":
      return "Kurir Reguler (JNE / J&T / SPX)";
    case "INSTANT":
      return "Instan / Same-Day (GoSend / GrabExpress)";
    case "PICKUP":
      return "Ambil di Toko (Store Pickup)";
  }
}

export function getOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case "PENDING_PAYMENT":
      return "Menunggu Pembayaran";
    case "PAID":
      return "Pembayaran Diterima";
    case "PACKING":
      return "Sedang Dipacking";
    case "READY_FOR_PICKUP":
      return "Siap Diambil di Toko";
    case "SHIPPED":
      return "Dalam Pengiriman";
    case "COMPLETED":
      return "Pesanan Selesai";
    case "CANCELLED":
      return "Dibatalkan";
    case "EXPIRED":
      return "Kadaluarsa";
  }
}
