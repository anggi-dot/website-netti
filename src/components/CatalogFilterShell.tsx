"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { StoreIcons } from "./icons/StoreIcons";
import type { StorefrontBrand } from "@/lib/types";

interface CatalogFilterValues {
  q: string;
  category: string;
  brand: string;
  minPrice: string;
  maxPrice: string;
  inStockOnly: boolean;
  bundleOnly: boolean;
}

function buildFilterUrl(next: CatalogFilterValues): string {
  const params = new URLSearchParams();
  if (next.q.trim()) params.set("q", next.q.trim());
  if (next.category) params.set("category", next.category);
  if (next.brand) params.set("brand", next.brand);
  if (next.minPrice.trim()) params.set("minPrice", next.minPrice.trim());
  if (next.maxPrice.trim()) params.set("maxPrice", next.maxPrice.trim());
  if (next.inStockOnly) params.set("inStockOnly", "true");
  if (next.bundleOnly) params.set("bundle", "true");
  const qs = params.toString();
  return qs ? `/katalog?${qs}` : "/katalog";
}

function FilterFormFields({
  categories,
  brands,
  values,
  autoDebounce = false,
  onSubmitted,
}: {
  categories: string[];
  brands: StorefrontBrand[];
  values: CatalogFilterValues;
  autoDebounce?: boolean;
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<CatalogFilterValues>(values);
  const debounceTimerRef = useRef<number | null>(null);
  const lastPushedUrlRef = useRef<string>(buildFilterUrl(values));

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  function scheduleReplace(next: CatalogFilterValues, delayMs: number) {
    if (!autoDebounce) return;
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      const targetUrl = buildFilterUrl(next);
      if (targetUrl !== lastPushedUrlRef.current) {
        lastPushedUrlRef.current = targetUrl;
        router.replace(targetUrl, { scroll: false });
      }
    }, delayMs);
  }

  function updateField<K extends keyof CatalogFilterValues>(
    key: K,
    value: CatalogFilterValues[K],
    debounceMs: number,
  ) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    scheduleReplace(next, debounceMs);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    const targetUrl = buildFilterUrl(draft);
    lastPushedUrlRef.current = targetUrl;
    router.push(targetUrl);
    onSubmitted?.();
  }

  return (
    <form method="GET" action="/katalog" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="side-q">Cari Produk / SKU</label>
        <input
          id="side-q"
          name="q"
          value={draft.q}
          onChange={(e) => updateField("q", e.target.value, 280)}
          className="input"
          placeholder="Nama produk atau SKU..."
        />
      </div>

      <div className="field">
        <label htmlFor="side-cat">Kategori</label>
        <select
          id="side-cat"
          name="category"
          value={draft.category}
          onChange={(e) => updateField("category", e.target.value, 120)}
          className="select"
        >
          <option value="">Semua Kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="side-brand">Brand</label>
        <select
          id="side-brand"
          name="brand"
          value={draft.brand}
          onChange={(e) => updateField("brand", e.target.value, 120)}
          className="select"
        >
          <option value="">Semua Brand</option>
          {brands.map((b) => (
            <option key={b.name} value={b.name}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 13, alignItems: "end" }}>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="side-min-price">Harga min (Rp)</label>
          <input
            id="side-min-price"
            name="minPrice"
            type="number"
            min={0}
            value={draft.minPrice}
            onChange={(e) => updateField("minPrice", e.target.value, 320)}
            className="input"
            placeholder="0"
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="side-max-price">Maks (Rp)</label>
          <input
            id="side-max-price"
            name="maxPrice"
            type="number"
            min={0}
            value={draft.maxPrice}
            onChange={(e) => updateField("maxPrice", e.target.value, 320)}
            className="input"
            placeholder="500000"
          />
        </div>
      </div>

      <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.86rem", fontWeight: 600, cursor: "pointer" }}>
          <input
            type="checkbox"
            name="inStockOnly"
            value="true"
            checked={draft.inStockOnly}
            onChange={(e) => updateField("inStockOnly", e.target.checked, 120)}
          />
          <span>Hanya Stok Tersedia</span>
        </label>

        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.86rem", fontWeight: 600, cursor: "pointer" }}>
          <input
            type="checkbox"
            name="bundle"
            value="true"
            checked={draft.bundleOnly}
            onChange={(e) => updateField("bundleOnly", e.target.checked, 120)}
          />
          <span>Khusus Paket Bundle</span>
        </label>
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <button type="submit" className="btn btn-cta" style={{ width: "100%", padding: "10px 18px", fontSize: "0.86rem" }}>
          <StoreIcons.Filter size={17} weight="bold" />
          <span>Terapkan filter</span>
        </button>
        <Link href="/katalog" onClick={onSubmitted} className="btn btn-soft" style={{ width: "100%", padding: "9px 18px", fontSize: "0.84rem" }}>
          Reset filter
        </Link>
      </div>
    </form>
  );
}

export function CatalogFilterShell({
  categories,
  brands,
  values,
  totalCount,
  children,
}: {
  categories: string[];
  brands: StorefrontBrand[];
  values: CatalogFilterValues;
  totalCount: number;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const valuesKey = `${values.q}|${values.category}|${values.brand}|${values.minPrice}|${values.maxPrice}|${values.inStockOnly}|${values.bundleOnly}`;

  return (
    <>
      {/* Bar Filter Mobile */}
      <div className="catalog-mobile-bar">
        <span style={{ fontSize: "0.86rem", color: "var(--netti-text-muted)", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
          {totalCount} produk ditemukan
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="btn btn-outline"
          style={{ padding: "7px 14px", fontSize: "0.84rem" }}
        >
          <StoreIcons.Sliders size={18} weight="bold" />
          <span>Filter</span>
        </button>
      </div>

      <div className="catalog-layout">
        {/* Sidebar Filter Desktop (Kiri) dengan debounced auto-apply */}
        <aside className="catalog-sidebar-desktop panel" aria-label="Filter katalog">
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <StoreIcons.Sliders size={18} weight="duotone" color="var(--netti-primary)" />
            <strong style={{ fontSize: "0.96rem" }}>Filter Produk</strong>
          </div>
          <FilterFormFields
            key={`desktop-${valuesKey}`}
            categories={categories}
            brands={brands}
            values={values}
            autoDebounce
          />
        </aside>

        {/* Grid Produk */}
        <div>{children}</div>
      </div>

      {/* Drawer Filter Mobile */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="drawer-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Filter produk"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileOpen(false);
            }}
          >
            <motion.div
              className="drawer-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 36 }}
            >
              <div className="drawer-header">
                <strong>Filter Katalog</strong>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Tutup filter"
                  style={{
                    border: "none",
                    background: "var(--netti-primary-subtle)",
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <StoreIcons.Close size={18} weight="bold" />
                </button>
              </div>
              <div className="drawer-body">
                <FilterFormFields
                  key={`mobile-${valuesKey}`}
                  categories={categories}
                  brands={brands}
                  values={values}
                  onSubmitted={() => setMobileOpen(false)}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
