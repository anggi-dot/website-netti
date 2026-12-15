"use client";

import React, { createContext, useContext, useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { StorefrontProductSummary } from "@/lib/types";

export const WISHLIST_STORAGE_KEY = "netti_storefront_wishlist_v1";

type Listener = () => void;
const listeners = new Set<Listener>();

function emitWishlistChange() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // ignore subscriber failure
    }
  }
}

function subscribeWishlist(listener: Listener): () => void {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === WISHLIST_STORAGE_KEY) listener();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

const EMPTY_LIST: StorefrontProductSummary[] = [];
let cachedRaw: string | null = null;
let cachedParsed: StorefrontProductSummary[] = EMPTY_LIST;

function getClientWishlistSnapshot(): StorefrontProductSummary[] {
  if (typeof window === "undefined") return EMPTY_LIST;
  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_LIST;
      return cachedParsed;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_LIST;
      return cachedParsed;
    }
    cachedParsed = parsed.filter(
      (item): item is StorefrontProductSummary =>
        Boolean(item && typeof item === "object" && typeof (item as { code?: unknown }).code === "string"),
    );
    return cachedParsed;
  } catch {
    cachedParsed = EMPTY_LIST;
    return cachedParsed;
  }
}

function getServerWishlistSnapshot(): StorefrontProductSummary[] {
  return EMPTY_LIST;
}

function writeWishlist(next: StorefrontProductSummary[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next.slice(0, 60));
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next.slice(0, 60);
  } catch {
    // ignore quota errors
  }
  emitWishlistChange();
}

interface WishlistContextValue {
  items: StorefrontProductSummary[];
  count: number;
  isSaved: (code: string) => boolean;
  toggleItem: (product: StorefrontProductSummary) => void;
  clearAll: () => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    return {
      items: EMPTY_LIST,
      count: 0,
      isSaved: () => false,
      toggleItem: () => {},
      clearAll: () => {},
    };
  }
  return ctx;
}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(
    subscribeWishlist,
    getClientWishlistSnapshot,
    getServerWishlistSnapshot,
  );

  const value: WishlistContextValue = {
    items,
    count: items.length,
    isSaved: (code: string) => items.some((i) => i.code === code),
    toggleItem: (product: StorefrontProductSummary) => {
      const exists = items.some((i) => i.code === product.code);
      if (exists) {
        writeWishlist(items.filter((i) => i.code !== product.code));
        toast.info(`"${product.name}" dihapus dari Wishlist.`);
      } else {
        writeWishlist([product, ...items]);
        toast.success(`"${product.name}" disimpan ke Wishlist.`);
      }
    },
    clearAll: () => {
      writeWishlist([]);
    },
  };

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
