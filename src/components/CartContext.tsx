"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { CartItem } from "@/lib/types";
import { toast } from "sonner";

const CART_STORAGE_KEY = "netti_storefront_cart_v1";
const CART_EVENT = "netti-cart-updated";
const EMPTY_ITEMS: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedSnapshot: CartItem[] = EMPTY_ITEMS;

function readCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_ITEMS;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_ITEMS;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as unknown;
    cachedSnapshot = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY_ITEMS;
    return cachedSnapshot;
  } catch {
    return EMPTY_ITEMS;
  }
}

function writeCartSnapshot(next: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedSnapshot = next;
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // ignore quota errors
  }
}

function subscribeCart(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => listener();
  window.addEventListener("storage", handler);
  window.addEventListener(CART_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CART_EVENT, handler);
  };
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  totalWeightGrams: number;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem, showDrawer?: boolean) => void;
  updateQty: (skuCode: string, qty: number) => void;
  removeItem: (skuCode: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeCart,
    readCartSnapshot,
    getServerSnapshot,
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const qtyControllersRef = useRef<Map<string, AbortController>>(new Map());

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addItem = useCallback((incoming: CartItem, showDrawer = false) => {
    const prev = readCartSnapshot();
    const existing = prev.find((i) => i.skuCode === incoming.skuCode);
    if (!existing) {
      writeCartSnapshot([...prev, incoming]);
    } else {
      const nextQty = Math.min(
        incoming.maxQty > 0 ? incoming.maxQty : 99,
        existing.qty + incoming.qty,
      );
      writeCartSnapshot(
        prev.map((i) =>
          i.skuCode === incoming.skuCode
            ? { ...i, qty: nextQty, maxQty: incoming.maxQty }
            : i,
        ),
      );
    }
    if (showDrawer) {
      setDrawerOpen(true);
    }
    toast.success(`${incoming.name} ditambahkan ke keranjang`, {
      description: `${incoming.qty} pcs · Rp ${incoming.price.toLocaleString("id-ID")}`,
      duration: 2400,
    });
  }, []);

  // Safe Optimistic UI update with live POS stock verification & automatic rollback
  const updateQty = useCallback((skuCode: string, qty: number) => {
    const prev = readCartSnapshot();
    const target = prev.find((i) => i.skuCode === skuCode);
    if (!target) return;

    const bounded = Math.min(target.maxQty > 0 ? target.maxQty : 99, Math.max(0, qty));
    const next = prev
      .map((i) => (i.skuCode === skuCode ? { ...i, qty: bounded } : i))
      .filter((i) => i.qty > 0);
    writeCartSnapshot(next);

    // Abort any stale in-flight stock check for this SKU (deduplication on rapid +/- taps)
    const prevCtrl = qtyControllersRef.current.get(skuCode);
    if (prevCtrl) prevCtrl.abort();

    if (bounded <= 0) {
      qtyControllersRef.current.delete(skuCode);
      return;
    }

    const ctrl = new AbortController();
    qtyControllersRef.current.set(skuCode, ctrl);
    const timeoutId = window.setTimeout(() => ctrl.abort(), 4000);

    void fetch(`/api/storefront/products/${encodeURIComponent(target.productCode)}`, {
      signal: ctrl.signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) return;
        const detail = (await res.json()) as {
          availableQty?: number;
          variants?: Array<{ skuCode?: string; availableQty?: number }>;
        };
        const variant = detail.variants?.find((v) => v.skuCode === skuCode);
        const liveAvail =
          typeof variant?.availableQty === "number"
            ? variant.availableQty
            : typeof detail.availableQty === "number"
              ? detail.availableQty
              : null;

        if (liveAvail !== null && bounded > liveAvail) {
          const current = readCartSnapshot();
          const rolledBack = current
            .map((i) =>
              i.skuCode === skuCode
                ? { ...i, qty: Math.max(0, liveAvail), maxQty: liveAvail }
                : i,
            )
            .filter((i) => i.qty > 0);
          writeCartSnapshot(rolledBack);
          toast.warning(
            liveAvail <= 0
              ? `Stok "${target.name}" baru saja habis — item dikeluarkan dari keranjang.`
              : `Stok "${target.name}" tersisa ${liveAvail} pcs — jumlah otomatis disesuaikan.`,
          );
        }
      })
      .catch(() => {
        // Ignore aborts/offline errors; final stock check still enforced atomically at checkout
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        if (qtyControllersRef.current.get(skuCode) === ctrl) {
          qtyControllersRef.current.delete(skuCode);
        }
      });
  }, []);

  const removeItem = useCallback((skuCode: string) => {
    const prev = readCartSnapshot();
    const target = prev.find((i) => i.skuCode === skuCode);
    writeCartSnapshot(prev.filter((i) => i.skuCode !== skuCode));
    if (target) {
      toast.info(`${target.name} dihapus dari keranjang`, { duration: 2000 });
    }
  }, []);

  const clearCart = useCallback(() => {
    writeCartSnapshot([]);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    const totalItems = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const totalWeightGrams = items.reduce(
      (sum, item) => sum + item.weightGrams * item.qty,
      0,
    );

    return {
      items,
      totalItems,
      subtotal,
      totalWeightGrams,
      drawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQty,
      removeItem,
      clearCart,
    };
  }, [
    items,
    drawerOpen,
    openDrawer,
    closeDrawer,
    addItem,
    updateQty,
    removeItem,
    clearCart,
  ]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart harus dipanggil di dalam CartProvider");
  }
  return ctx;
}
