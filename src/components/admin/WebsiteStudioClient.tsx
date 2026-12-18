"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { StoreIcons } from "@/components/icons/StoreIcons";
import type {
  WebsiteLayoutSection,
  WebsitePopupConfig,
  WebsiteSectionBgTheme,
  WebsiteSectionType,
} from "@/lib/types";
import type { WebsiteStudioConfig } from "@/lib/studio-store";

const SECTION_META: Record<WebsiteSectionType, { label: string; supportsFilter?: boolean }> = {
  HERO_BENTO: { label: "Hero Utama + 2 Kartu Samping" },
  TRIPLE_BANNERS: { label: "Banner Promo 3 Kolom" },
  SERVICE_STRIP: { label: "Strip Layanan 3 Kolom" },
  PRODUCT_SHELF: { label: "Rak Produk Horizontal (Filter Kategori/Brand)", supportsFilter: true },
  EDITORIAL_SPOTLIGHT: { label: "Editorial Spotlight (Poster Kiri + Produk Kanan)", supportsFilter: true },
  FLASH_SALE: { label: "Strip Flash Sale & Promo Aktif" },
  CATEGORIES: { label: "Grid Kategori Kebutuhan Bayi" },
  BRANDS: { label: "Etalase Brand Resmi" },
  CATEGORY_SHOWCASE: { label: "Katalog Tab Filter Kategori" },
  ACCOUNT_MEMBER: { label: "Kartu Daftar Akun Gratis & Member Bulanan" },
  COMMUNITY_REFERRAL: { label: "Banner Komunitas & Mitra Referral" },
};

const BG_THEMES: Array<{ value: WebsiteSectionBgTheme; label: string; swatch: string }> = [
  { value: "white", label: "Putih Bersih", swatch: "#FFFFFF" },
  { value: "blush-peach", label: "Blush Peach (Gradasi Hangat)", swatch: "linear-gradient(135deg,#FFF7F5,#FDF2F8)" },
  { value: "soft-lilac", label: "Pastel Lilac (Gradasi Lembut)", swatch: "linear-gradient(135deg,#F5F0FF,#FDF2F8)" },
  { value: "soft-rose", label: "Soft Rose (Gradasi Pink)", swatch: "linear-gradient(135deg,#FCE7F3,#FFF8FB)" },
  { value: "cool-slate", label: "Cool Slate Netral", swatch: "#F8FAFC" },
];

export function WebsiteStudioClient({ initialConfig }: { initialConfig: WebsiteStudioConfig }) {
  const router = useRouter();
  const [sections, setSections] = useState<WebsiteLayoutSection[]>(initialConfig.layoutSections);
  const [popup, setPopup] = useState<WebsitePopupConfig>(initialConfig.popupConfig);
  const [newType, setNewType] = useState<WebsiteSectionType>("PRODUCT_SHELF");
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(1);

  function updateSection(idx: number, patch: Partial<WebsiteLayoutSection>) {
    setSections((curr) => curr.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function moveSection(from: number, to: number) {
    if (to < 0 || to >= sections.length || from === to) return;
    setSections((curr) => {
      const next = [...curr];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  }

  function addSection() {
    const meta = SECTION_META[newType];
    const created: WebsiteLayoutSection = {
      id: `sec-${Date.now()}`,
      type: newType,
      title: meta.label,
      subtitle: newType === "EDITORIAL_SPOTLIGHT" ? "Kurasi spesial pilihan Bunda di Baby Shop by Netti." : "",
      badge: newType === "PRODUCT_SHELF" ? "Baru!" : newType === "EDITORIAL_SPOTLIGHT" ? "Pilihan kado" : "",
      ctaLabel: "Lihat semua",
      ctaUrl: "/katalog",
      bgTheme: newType === "EDITORIAL_SPOTLIGHT" ? "soft-lilac" : "blush-peach",
      isActive: true,
    };
    setSections((curr) => [...curr, created]);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/website/studio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ layoutSections: sections, popupConfig: popup }),
      });
      const json = (await res.json()) as { config?: WebsiteStudioConfig; message?: string };
      if (!res.ok) {
        toast.error(json.message || "Gagal menyimpan Website Studio.");
        return;
      }
      if (json.config) {
        setSections(json.config.layoutSections);
        setPopup(json.config.popupConfig);
      }
      setPreviewKey((k) => k + 1);
      setLastSavedAt(new Date().toLocaleTimeString("id-ID"));
      toast.success("Perubahan Website Studio tersimpan & langsung aktif di netti.id!");
    } catch {
      toast.error("Koneksi terganggu saat menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/session", { method: "DELETE" });
    router.replace("/admin/login");
  }

  return (
    <div className="container content-fade-in" style={{ paddingTop: 20, paddingBottom: 40 }}>
      {/* Header Admin Terisolasi */}
      <div className="panel" style={{ marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <span className="cms-eyebrow">CMS Terisolasi · Terpisah dari ALPOSIA POS</span>
          <h1 className="section-title" style={{ marginTop: 4, fontSize: "1.35rem" }}>
            Website Studio — Layout, Gradasi &amp; Pop-up netti.id
          </h1>
          <p className="footer-muted">
            Perubahan di sini hanya memengaruhi tampilan website toko dan tidak menyentuh database kasir/HPP/keuangan ALPOSIA.
          </p>
          <div
            className={`cms-sync-status ${saving ? "is-syncing" : lastSavedAt ? "is-ok" : ""}`}
            role="status"
            aria-live="polite"
          >
            <span className="cms-sync-dot" aria-hidden="true" />
            <span>
              {saving
                ? "Menyimpan ke config lokal..."
                : lastSavedAt
                  ? `Tersimpan ke config lokal (tidak menyentuh BOS) · ${lastSavedAt}`
                  : "Config lokal terisolasi — tidak memakai koneksi BOS"}
            </span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <Link href="/admin/website/banners" className="btn btn-outline">
            Kelola Banner WebP
          </Link>
          <Link href="/" target="_blank" className="btn btn-soft">
            Lihat Storefront ↗
          </Link>
          <button type="button" onClick={handleLogout} className="btn btn-outline">
            Keluar
          </button>
        </div>
      </div>

      {/* 1. MODULAR SECTION BUILDER */}
      <section className="panel" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
          <div>
            <h2 className="section-title" style={{ fontSize: "1.06rem" }}>
              Susunan Section Beranda ({sections.length})
            </h2>
            <p className="footer-muted">
              Seret kartu atau pakai tombol ↑/↓ untuk mengubah urutan. Warna gradasi latar hanya tampil di Desktop (HP tetap putih bersih).
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <label htmlFor="studio-new-type" style={{ fontSize: "0.8rem", fontWeight: 700 }}>
              Tipe section:
            </label>
            <select
              id="studio-new-type"
              className="select"
              style={{ width: "auto", minWidth: 220 }}
              value={newType}
              onChange={(e) => setNewType(e.target.value as WebsiteSectionType)}
            >
              {(Object.keys(SECTION_META) as WebsiteSectionType[]).map((t) => (
                <option key={t} value={t}>
                  {SECTION_META[t].label}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-cta" onClick={addSection}>
              <StoreIcons.Plus size={16} weight="bold" />
              <span>Tambah section</span>
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {sections.map((sec, idx) => {
            const meta = SECTION_META[sec.type];
            const themeObj = BG_THEMES.find((t) => t.value === sec.bgTheme) ?? BG_THEMES[0];
            return (
              <div
                key={sec.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) moveSection(dragIdx, idx);
                  setDragIdx(null);
                }}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: "1px solid var(--netti-border)",
                  background: sec.isActive ? "#ffffff" : "#f8fafc",
                  opacity: sec.isActive ? 1 : 0.65,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="cms-pos-chip" style={{ cursor: "grab" }}>
                      ☰ #{idx + 1}
                    </span>
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 999,
                        border: "1px solid #cbd5e1",
                        background: themeObj.swatch,
                        display: "inline-block",
                      }}
                    />
                    <strong style={{ fontSize: "0.9rem" }}>{meta.label}</strong>
                  </div>

                  <div className="cms-card-actions" style={{ marginTop: 0 }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.82rem", fontWeight: 700, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={sec.isActive}
                        onChange={(e) => updateSection(idx, { isActive: e.target.checked })}
                      />
                      <span>Aktif</span>
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, idx - 1)}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: "5px 10px", fontSize: "0.78rem" }}
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, idx + 1)}
                    >
                      ↓
                    </button>
                    {sections.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-destructive-ghost"
                        onClick={() => setSections((curr) => curr.filter((_, i) => i !== idx))}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`title-${sec.id}`}>Judul section</label>
                    <input
                      id={`title-${sec.id}`}
                      className="input"
                      value={sec.title}
                      onChange={(e) => updateSection(idx, { title: e.target.value })}
                    />
                  </div>

                  <div className="field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`bg-${sec.id}`}>Gradasi latar (Desktop)</label>
                    <select
                      id={`bg-${sec.id}`}
                      className="select"
                      value={sec.bgTheme}
                      onChange={(e) =>
                        updateSection(idx, { bgTheme: e.target.value as WebsiteSectionBgTheme })
                      }
                    >
                      {BG_THEMES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {meta.supportsFilter && (
                    <>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor={`sub-${sec.id}`}>Subjudul</label>
                        <input
                          id={`sub-${sec.id}`}
                          className="input"
                          value={sec.subtitle ?? ""}
                          onChange={(e) => updateSection(idx, { subtitle: e.target.value })}
                        />
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor={`badge-${sec.id}`}>Badge kecil</label>
                        <input
                          id={`badge-${sec.id}`}
                          className="input"
                          value={sec.badge ?? ""}
                          onChange={(e) => updateSection(idx, { badge: e.target.value })}
                        />
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor={`cat-${sec.id}`}>Filter kategori (opsional)</label>
                        <input
                          id={`cat-${sec.id}`}
                          className="input"
                          value={sec.filterCategory ?? ""}
                          placeholder="Skincare Bayi"
                          onChange={(e) => updateSection(idx, { filterCategory: e.target.value })}
                        />
                      </div>
                      <div className="field" style={{ marginBottom: 0 }}>
                        <label htmlFor={`brand-${sec.id}`}>Filter brand (opsional)</label>
                        <input
                          id={`brand-${sec.id}`}
                          className="input"
                          value={sec.filterBrand ?? ""}
                          placeholder="Moell"
                          onChange={(e) => updateSection(idx, { filterBrand: e.target.value })}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. POP-UP SAMBUTAN & TAB MELAYANG KANAN */}
      <section className="panel" style={{ marginBottom: 16 }}>
        <h2 className="section-title" style={{ fontSize: "1.06rem", marginBottom: 12 }}>
          Pop-up Sambutan &amp; Tab Melayang Kanan
        </h2>
        <div className="two-col" style={{ marginTop: 0 }}>
          <div style={{ padding: 14, borderRadius: 12, border: "1px solid var(--netti-border)" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, marginBottom: 12, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={popup.floatingTabEnabled}
                onChange={(e) => setPopup({ ...popup, floatingTabEnabled: e.target.checked })}
              />
              <span>Aktifkan Tab Melayang Kanan</span>
            </label>
            <div className="field">
              <label htmlFor="ft-label">Label tab melayang</label>
              <input
                id="ft-label"
                className="input"
                value={popup.floatingTabLabel}
                onChange={(e) => setPopup({ ...popup, floatingTabLabel: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ft-title">Judul panel promo</label>
              <input
                id="ft-title"
                className="input"
                value={popup.floatingTabTitle}
                onChange={(e) => setPopup({ ...popup, floatingTabTitle: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ft-body">Isi panel promo</label>
              <textarea
                id="ft-body"
                className="textarea"
                rows={2}
                value={popup.floatingTabBody}
                onChange={(e) => setPopup({ ...popup, floatingTabBody: e.target.value })}
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="ft-code">Kode voucher utama</label>
              <input
                id="ft-code"
                className="input"
                value={popup.floatingTabVoucherCode}
                onChange={(e) =>
                  setPopup({ ...popup, floatingTabVoucherCode: e.target.value.toUpperCase() })
                }
              />
            </div>
          </div>

          <div style={{ padding: 14, borderRadius: 12, border: "1px solid var(--netti-border)" }}>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700, marginBottom: 12, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={popup.welcomeModalEnabled}
                onChange={(e) => setPopup({ ...popup, welcomeModalEnabled: e.target.checked })}
              />
              <span>Aktifkan Modal Sambutan (1× per sesi)</span>
            </label>
            <div className="field">
              <label htmlFor="wm-badge">Badge atas pop-up</label>
              <input
                id="wm-badge"
                className="input"
                value={popup.welcomeModalBadge}
                onChange={(e) => setPopup({ ...popup, welcomeModalBadge: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="wm-title">Judul pop-up</label>
              <input
                id="wm-title"
                className="input"
                value={popup.welcomeModalTitle}
                onChange={(e) => setPopup({ ...popup, welcomeModalTitle: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="wm-body">Pesan pop-up</label>
              <textarea
                id="wm-body"
                className="textarea"
                rows={2}
                value={popup.welcomeModalBody}
                onChange={(e) => setPopup({ ...popup, welcomeModalBody: e.target.value })}
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="wm-cta">Teks tombol CTA</label>
                <input
                  id="wm-cta"
                  className="input"
                  value={popup.welcomeModalCtaLabel}
                  onChange={(e) => setPopup({ ...popup, welcomeModalCtaLabel: e.target.value })}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="wm-code">Kode voucher</label>
                <input
                  id="wm-code"
                  className="input"
                  value={popup.welcomeModalVoucherCode}
                  onChange={(e) =>
                    setPopup({ ...popup, welcomeModalVoucherCode: e.target.value.toUpperCase() })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Tombol Simpan & Live Preview */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginTop: 18, paddingTop: 14, borderTop: "1px solid var(--netti-border)" }}>
          <button type="button" className="btn btn-cta" disabled={saving} onClick={handleSave}>
            {saving ? "Menyimpan..." : "Simpan Website Studio"}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setShowPreview((v) => !v)}
          >
            {showPreview ? "Tutup Live Preview" : "Buka Live Preview"}
          </button>
        </div>

        {showPreview && (
          <div style={{ marginTop: 14, border: "1px solid var(--netti-border)", borderRadius: 12, overflow: "hidden", background: "#f8fafc" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 14px", background: "#f1f5f9", borderBottom: "1px solid var(--netti-border)" }}>
              <strong style={{ fontSize: "0.84rem" }}>Live Preview Storefront (Same-Origin Terisolasi)</strong>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  className={`btn ${previewDevice === "desktop" ? "btn-cta" : "btn-outline"}`}
                  style={{ padding: "5px 12px", fontSize: "0.76rem" }}
                  onClick={() => setPreviewDevice("desktop")}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  className={`btn ${previewDevice === "mobile" ? "btn-cta" : "btn-outline"}`}
                  style={{ padding: "5px 12px", fontSize: "0.76rem" }}
                  onClick={() => setPreviewDevice("mobile")}
                >
                  HP (390px)
                </button>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "center", padding: 12 }}>
              <iframe
                key={previewKey}
                title="Live Preview netti.id"
                src="/"
                style={{
                  width: previewDevice === "mobile" ? 390 : "100%",
                  height: 620,
                  border: "1px solid #cbd5e1",
                  borderRadius: 10,
                  background: "#ffffff",
                }}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
