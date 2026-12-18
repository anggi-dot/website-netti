"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle,
  ClockCountdown,
  DotsSixVertical,
  Plus,
  Sparkle,
  Trash,
} from "@/components/icons/StoreIcons";
import {
  BANNER_POSITION_META,
  WEBSITE_BANNER_LINK_TYPES,
  WEBSITE_BANNER_POSITIONS,
  isBannerInSchedule,
  websiteBannerFormSchema,
  type WebsiteBannerDto,
  type WebsiteBannerFormValues,
  type WebsiteBannerPosition,
} from "@/lib/banner-schema";
import { validateBannerUploadFile } from "@/lib/banner-upload";

const QUERY_KEY = ["admin-website-banners"] as const;

function toLocalDateTimeInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatScheduleLabel(start: string | null, end: string | null): string {
  if (!start && !end) return "Selalu tayang";
  const fmt = (s: string) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return s;
    return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  };
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `Mulai ${fmt(start)}`;
  return `Sampai ${fmt(end!)}`;
}

const EMPTY_FORM: WebsiteBannerFormValues = {
  title: "",
  subtitle: "",
  ctaLabel: "Lihat Promo",
  position: "HERO_SLIDER",
  imageUrlDesktop: "/banners/hero-skincare.webp",
  imageUrlMobile: "/banners/hero-skincare.webp",
  linkUrl: "/katalog",
  linkType: "INTERNAL",
  isActive: true,
  sortOrder: 1,
  startDate: "",
  endDate: "",
};

export function BannerCmsClient({
  initialBanners,
}: {
  initialBanners: WebsiteBannerDto[];
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filterPos, setFilterPos] = useState<"ALL" | WebsiteBannerPosition>("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [uploadingVariant, setUploadingVariant] = useState<"desktop" | "mobile" | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const {
    data: banners = initialBanners,
    isLoading,
    isError,
    isFetching,
  } = useQuery<WebsiteBannerDto[]>({
    queryKey: QUERY_KEY,
    initialData: initialBanners,
    queryFn: async () => {
      const res = await fetch("/api/admin/website/banners?includeInactive=true", {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Gagal memuat banner");
      const json = (await res.json()) as { banners?: WebsiteBannerDto[] };
      return json.banners ?? [];
    },
  });

  const syncState = isError ? "error" : isFetching ? "syncing" : "ok";
  const syncText = isError
    ? "Gagal sinkron dengan BOS — periksa koneksi atau sesi admin"
    : isFetching
      ? "Menyinkronkan dengan BOS..."
      : "Tersinkron dengan BOS";

  const form = useForm<WebsiteBannerFormValues>({
    resolver: zodResolver(websiteBannerFormSchema),
    defaultValues: EMPTY_FORM,
  });

  const watched = useWatch({ control: form.control });
  const activePosMeta =
    BANNER_POSITION_META[(watched.position as WebsiteBannerPosition) || "HERO_SLIDER"];

  const filteredBanners = useMemo(() => {
    if (filterPos === "ALL") return banners;
    return banners.filter((b) => b.position === filterPos);
  }, [banners, filterPos]);

  const saveMutation = useMutation({
    mutationFn: async (values: WebsiteBannerFormValues) => {
      const url = editingId
        ? `/api/admin/website/banners/${encodeURIComponent(editingId)}`
        : "/api/admin/website/banners";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = (await res.json()) as { banner?: WebsiteBannerDto; message?: string };
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan banner.");
      return json.banner;
    },
    onSuccess: () => {
      toast.success(editingId ? "Banner berhasil diperbarui!" : "Banner baru berhasil ditambahkan!");
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      router.refresh();
      setEditingId(null);
      form.reset(EMPTY_FORM);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/admin/website/banners/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(json.message || "Gagal mengubah status aktif.");
    },
    onMutate: async ({ id, isActive }) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEY });
      const previous = queryClient.getQueryData<WebsiteBannerDto[]>(QUERY_KEY);
      if (previous) {
        queryClient.setQueryData<WebsiteBannerDto[]>(
          QUERY_KEY,
          previous.map((item) => (item.id === id ? { ...item, isActive } : item)),
        );
      }
      return { previous };
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(QUERY_KEY, context.previous);
      }
      toast.error(`${err.message} Status dikembalikan seperti semula.`);
    },
    onSuccess: (_data, vars) => {
      toast.success(vars.isActive ? "Banner diaktifkan." : "Banner dinonaktifkan.");
      router.refresh();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (updates: Array<{ id: string; sortOrder: number }>) => {
      for (const item of updates) {
        const res = await fetch(`/api/admin/website/banners/${encodeURIComponent(item.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: item.sortOrder }),
        });
        if (!res.ok) {
          const json = (await res.json().catch(() => ({}))) as { message?: string };
          throw new Error(json.message || "Gagal memperbarui urutan banner.");
        }
      }
    },
    onMutate: async (updates) => {
      await queryClient.cancelQueries({ queryKey: QUERY_KEY });
      const previous = queryClient.getQueryData<WebsiteBannerDto[]>(QUERY_KEY);
      if (previous) {
        const orderMap = new Map(updates.map((u) => [u.id, u.sortOrder]));
        const next = previous
          .map((item) =>
            orderMap.has(item.id)
              ? { ...item, sortOrder: orderMap.get(item.id) as number }
              : item,
          )
          .sort((a, b) => a.sortOrder - b.sortOrder);
        queryClient.setQueryData<WebsiteBannerDto[]>(QUERY_KEY, next);
      }
      return { previous };
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(QUERY_KEY, context.previous);
      }
      toast.error(`${err.message} Urutan dikembalikan ke posisi sebelumnya.`);
    },
    onSuccess: () => {
      toast.success("Urutan tayang banner berhasil diperbarui.");
      router.refresh();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });

  function applyReorder(sourceId: string, targetId: string) {
    if (sourceId === targetId || reorderMutation.isPending) return;
    const list = [...filteredBanners];
    const fromIdx = list.findIndex((b) => b.id === sourceId);
    const toIdx = list.findIndex((b) => b.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;

    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);

    const updates: Array<{ id: string; sortOrder: number }> = [];
    list.forEach((b, idx) => {
      const nextOrder = idx + 1;
      if (b.sortOrder !== nextOrder) {
        updates.push({ id: b.id, sortOrder: nextOrder });
      }
    });
    if (updates.length > 0) {
      reorderMutation.mutate(updates);
    }
  }

  function moveBannerByOffset(bannerId: string, delta: -1 | 1) {
    const idx = filteredBanners.findIndex((b) => b.id === bannerId);
    const target = filteredBanners[idx + delta];
    if (!target) return;
    applyReorder(bannerId, target.id);
  }

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/website/banners/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(json.message || "Gagal menghapus banner.");
    },
    onSuccess: (_data, deletedId) => {
      toast.success("Banner dihapus.");
      if (editingId === deletedId) {
        setEditingId(null);
        form.reset(EMPTY_FORM);
      }
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      router.refresh();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  async function handleFileUpload(variant: "desktop" | "mobile", file: File | null) {
    if (!file) return;

    const preflight = validateBannerUploadFile(file);
    if (!preflight.ok) {
      toast.error(preflight.message);
      return;
    }

    setUploadingVariant(variant);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("variant", variant);
      const res = await fetch("/api/admin/website/banners/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        url?: string;
        width?: number;
        height?: number;
        sizeBytes?: number;
        message?: string;
      };
      if (!res.ok || !json.url) {
        throw new Error(json.message || "Gagal mengunggah gambar.");
      }
      if (variant === "desktop") {
        form.setValue("imageUrlDesktop", json.url, { shouldValidate: true });
        if (!form.getValues("imageUrlMobile")) {
          form.setValue("imageUrlMobile", json.url, { shouldValidate: true });
        }
      } else {
        form.setValue("imageUrlMobile", json.url, { shouldValidate: true });
      }
      const kb = Math.max(1, Math.round((json.sizeBytes ?? 0) / 1024));
      toast.success(`Gambar ${variant} dikompres Sharp ke WebP (${json.width}×${json.height}, ${kb} KB)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload gagal.");
    } finally {
      setUploadingVariant(null);
    }
  }

  function startEdit(banner: WebsiteBannerDto) {
    setEditingId(banner.id);
    form.reset({
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      ctaLabel: banner.ctaLabel ?? "",
      position: banner.position,
      imageUrlDesktop: banner.imageUrlDesktop,
      imageUrlMobile: banner.imageUrlMobile,
      linkUrl: banner.linkUrl,
      linkType: banner.linkType,
      isActive: banner.isActive,
      sortOrder: banner.sortOrder,
      startDate: toLocalDateTimeInput(banner.startDate),
      endDate: toLocalDateTimeInput(banner.endDate),
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startCreateNew() {
    setEditingId(null);
    form.reset({
      ...EMPTY_FORM,
      position: filterPos === "ALL" ? "HERO_SLIDER" : filterPos,
      sortOrder: filteredBanners.length + 1,
    });
  }

  const previewImg =
    previewMode === "desktop"
      ? watched.imageUrlDesktop || "/banners/hero-skincare.webp"
      : watched.imageUrlMobile || watched.imageUrlDesktop || "/banners/hero-skincare.webp";

  return (
    <div className="container content-fade-in" style={{ marginTop: 20 }}>
      {/* Header CMS */}
      <div className="cms-header">
        <div>
          <span className="cms-eyebrow">
            <Sparkle size={14} weight="fill" />
            <span>CMS Website Storefront (netti.id)</span>
          </span>
          <h1 className="section-title" style={{ fontSize: "1.45rem", marginTop: 6 }}>
            Kelola Banner Editable ({banners.length})
          </h1>
          <p className="footer-muted">
            Unggah gambar otomatis dikompres Sharp ke <code>.webp</code>, validasi Zod, dan pratinjau langsung sebelum tayang.
          </p>
          <div
            className={`cms-sync-status ${syncState === "error" ? "is-error" : syncState === "syncing" ? "is-syncing" : "is-ok"}`}
            role="status"
            aria-live="polite"
          >
            <span className="cms-sync-dot" aria-hidden="true" />
            <span>{syncText}</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href="/admin/website/studio" className="btn btn-outline" style={{ padding: "9px 18px", fontSize: "0.84rem" }}>
            <span>Website Studio (Layout &amp; Pop-up)</span>
          </Link>
          <Link href="/" className="btn btn-outline" style={{ padding: "9px 18px", fontSize: "0.84rem" }}>
            <span>Lihat beranda</span>
            <ArrowRight size={16} weight="bold" />
          </Link>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={startCreateNew}
            className="btn btn-cta"
            style={{ padding: "9px 18px", fontSize: "0.84rem" }}
          >
            <Plus size={16} weight="bold" />
            <span>Tambah banner</span>
          </motion.button>
        </div>
      </div>

      {/* Filter Posisi dengan layoutId Tab Indicator */}
      <div className="cms-tabs" role="tablist" aria-label="Filter posisi banner">
        {(["ALL", ...WEBSITE_BANNER_POSITIONS] as const).map((pos) => {
          const active = filterPos === pos;
          const count =
            pos === "ALL" ? banners.length : banners.filter((b) => b.position === pos).length;
          return (
            <button
              key={pos}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilterPos(pos)}
              className={`cms-tab-btn ${active ? "active" : ""}`}
            >
              {active && (
                <motion.span
                  layoutId="cmsBannerTab"
                  className="cms-tab-pill"
                  transition={{ type: "spring", stiffness: 450, damping: 36 }}
                />
              )}
              <span className="cms-tab-label">
                {pos === "ALL" ? "Semua" : BANNER_POSITION_META[pos].shortLabel} ({count})
              </span>
            </button>
          );
        })}
      </div>

      <div className="cms-grid">
        {/* Kolom Kiri: Form Tambah/Edit + Live Preview */}
        <section className="panel" aria-label="Form banner dan pratinjau langsung">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 800 }}>
              {editingId ? "Edit Banner Terpilih" : "Buat Banner Baru"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={startCreateNew}
                className="btn btn-soft"
                style={{ padding: "5px 12px", fontSize: "0.76rem" }}
              >
                Batal Edit
              </button>
            )}
          </div>

          {/* Live Preview Panel */}
          <div className="cms-preview-box">
            <div className="cms-preview-bar">
              <strong style={{ fontSize: "0.8rem" }}>
                Live Preview · {activePosMeta.label}
              </strong>
              <div className="cms-device-switch">
                {(["desktop", "mobile"] as const).map((dev) => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => setPreviewMode(dev)}
                    className={`cms-device-btn ${previewMode === dev ? "active" : ""}`}
                  >
                    {previewMode === dev && (
                      <motion.span
                        layoutId="cmsPreviewDevice"
                        className="cms-device-pill"
                        transition={{ type: "spring", stiffness: 480, damping: 36 }}
                      />
                    )}
                    <span style={{ position: "relative", zIndex: 1 }}>
                      {dev === "desktop" ? "Desktop" : "Mobile"}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div
              className={`cms-preview-stage ${previewMode === "mobile" ? "is-mobile" : ""} pos-${(watched.position || "HERO_SLIDER").toLowerCase()}`}
            >
              <img src={previewImg} alt={watched.title || "Pratinjau banner"} className="cms-preview-img" />
              <div className="cms-preview-scrim" />
              <div className="cms-preview-copy">
                <span className="cms-preview-badge">{activePosMeta.shortLabel}</span>
                <strong>{watched.title || "Judul Banner Promo"}</strong>
                {watched.subtitle && <p>{watched.subtitle}</p>}
                {watched.ctaLabel && (
                  <span className="cms-preview-cta">
                    {watched.ctaLabel} →
                  </span>
                )}
              </div>
            </div>
          </div>

          <form
            onSubmit={form.handleSubmit((vals) => saveMutation.mutate(vals))}
            style={{ display: "grid", gap: 12, marginTop: 16 }}
          >
            <div className="cms-field-row-pos">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="banner-position">Posisi Slot Banner *</label>
                <select id="banner-position" className="select" {...form.register("position")}>
                  {WEBSITE_BANNER_POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {BANNER_POSITION_META[p].label} ({p})
                    </option>
                  ))}
                </select>
                <span className="footer-muted" style={{ fontSize: "0.74rem" }}>
                  Rekomendasi: Desktop {activePosMeta.recommendedDesktop} · Mobile {activePosMeta.recommendedMobile}
                </span>
              </div>

              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="banner-order">Urutan</label>
                <input
                  id="banner-order"
                  type="number"
                  min={0}
                  max={999}
                  className="input"
                  style={{ fontVariantNumeric: "tabular-nums" }}
                  {...form.register("sortOrder", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="banner-title">Judul Banner *</label>
              <input
                id="banner-title"
                className="input"
                placeholder="Contoh: Promo Skincare Bayi Akhir Tahun"
                {...form.register("title")}
              />
              {form.formState.errors.title && (
                <span className="input-feedback error">{form.formState.errors.title.message}</span>
              )}
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="banner-subtitle">Subjudul (Opsional)</label>
              <input
                id="banner-subtitle"
                className="input"
                placeholder="Keterangan singkat promo atau keunggulan"
                {...form.register("subtitle")}
              />
            </div>

            <div className="cms-field-row-2">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="banner-cta">Teks Tombol CTA (Opsional)</label>
                <input
                  id="banner-cta"
                  className="input"
                  placeholder="Belanja Sekarang"
                  {...form.register("ctaLabel")}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="banner-link-type">Tipe Tautan</label>
                <select id="banner-link-type" className="select" {...form.register("linkType")}>
                  {WEBSITE_BANNER_LINK_TYPES.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="banner-link-url">URL Tujuan *</label>
              <input
                id="banner-link-url"
                className="input"
                placeholder="/katalog?brand=Moell atau https://..."
                {...form.register("linkUrl")}
              />
              {form.formState.errors.linkUrl && (
                <span className="input-feedback error">{form.formState.errors.linkUrl.message}</span>
              )}
            </div>

            {/* Upload Gambar Desktop (Sharp -> WebP) */}
            <div className="cms-upload-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <label htmlFor="banner-img-desktop" style={{ fontSize: "0.84rem", fontWeight: 700 }}>
                  Gambar Desktop (Auto Sharp → .webp) *
                </label>
                <label className="btn btn-soft" style={{ padding: "5px 12px", fontSize: "0.76rem", cursor: "pointer" }}>
                  <span>{uploadingVariant === "desktop" ? "Mengompres..." : "Unggah Gambar"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    style={{ display: "none" }}
                    disabled={uploadingVariant !== null}
                    onChange={(e) => void handleFileUpload("desktop", e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>
              <input
                id="banner-img-desktop"
                className="input"
                placeholder="/banners/uploads/..."
                {...form.register("imageUrlDesktop")}
              />
              {form.formState.errors.imageUrlDesktop && (
                <span className="input-feedback error">{form.formState.errors.imageUrlDesktop.message}</span>
              )}
            </div>

            {/* Upload Gambar Mobile (Sharp -> WebP) */}
            <div className="cms-upload-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <label htmlFor="banner-img-mobile" style={{ fontSize: "0.84rem", fontWeight: 700 }}>
                  Gambar Mobile (Auto Sharp → .webp) *
                </label>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ padding: "4px 10px", fontSize: "0.72rem" }}
                    onClick={() =>
                      form.setValue("imageUrlMobile", form.getValues("imageUrlDesktop"), {
                        shouldValidate: true,
                      })
                    }
                  >
                    Samakan Desktop
                  </button>
                  <label className="btn btn-soft" style={{ padding: "5px 12px", fontSize: "0.76rem", cursor: "pointer" }}>
                    <span>{uploadingVariant === "mobile" ? "Mengompres..." : "Unggah Gambar"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: "none" }}
                      disabled={uploadingVariant !== null}
                      onChange={(e) => void handleFileUpload("mobile", e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </div>
              <input
                id="banner-img-mobile"
                className="input"
                placeholder="/banners/uploads/..."
                {...form.register("imageUrlMobile")}
              />
              {form.formState.errors.imageUrlMobile && (
                <span className="input-feedback error">{form.formState.errors.imageUrlMobile.message}</span>
              )}
            </div>

            {/* Jadwal Tayang */}
            <div className="cms-field-row-2">
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="banner-start">Mulai Tayang (Opsional)</label>
                <input id="banner-start" type="datetime-local" className="input" {...form.register("startDate")} />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="banner-end">Selesai Tayang (Opsional)</label>
                <input id="banner-end" type="datetime-local" className="input" {...form.register("endDate")} />
                {form.formState.errors.endDate && (
                  <span className="input-feedback error">{form.formState.errors.endDate.message}</span>
                )}
              </div>
            </div>

            <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.88rem", fontWeight: 700, cursor: "pointer" }}>
              <input type="checkbox" {...form.register("isActive")} />
              <span>Aktifkan banner di storefront (mengikuti jadwal tayang)</span>
            </label>

            <motion.button
              type="submit"
              disabled={saveMutation.isPending || uploadingVariant !== null}
              whileTap={{ scale: 0.985 }}
              className="btn btn-cta"
              style={{ width: "100%" }}
            >
              <CheckCircle size={18} weight="bold" />
              <span>
                {saveMutation.isPending
                  ? "Menyimpan..."
                  : editingId
                    ? "Simpan Perubahan Banner"
                    : "Simpan & Tayangkan Banner"}
              </span>
            </motion.button>
          </form>
        </section>

        {/* Kolom Kanan: Daftar Banner Aktif & Terjadwal */}
        <section style={{ display: "grid", gap: 12, alignContent: "start" }} aria-label="Daftar banner tersimpan">
          {isLoading ? (
            <div className="panel" style={{ display: "grid", gap: 10 }}>
              <div className="skeleton-block" style={{ height: 84 }} />
              <div className="skeleton-block" style={{ height: 84 }} />
              <div className="skeleton-block" style={{ height: 84 }} />
            </div>
          ) : filteredBanners.length === 0 ? (
            <div className="empty-state-box">
              <strong>Belum ada banner di posisi ini</strong>
              <p className="footer-muted" style={{ textAlign: "left" }}>
                Gunakan formulir di sebelah kiri untuk menambahkan banner promo pada posisi ini.
              </p>
              <button
                type="button"
                onClick={startCreateNew}
                className="btn btn-cta"
                style={{ marginTop: 10 }}
              >
                <Plus size={16} weight="bold" />
                <span>Buat banner baru</span>
              </button>
            </div>
          ) : (
            <>
              <div className="cms-reorder-hint">
                <DotsSixVertical size={15} weight="bold" aria-hidden="true" />
                <span>
                  Seret kartu banner (<em>drag-and-drop</em> khusus Admin CMS) atau pakai tombol ↑ / ↓ untuk mengatur urutan tayang.
                </span>
              </div>
              {filteredBanners.map((b, idx) => {
                const liveNow = isBannerInSchedule(b);
                const isDragging = draggedId === b.id;
                const isDragOver = dragOverId === b.id && draggedId !== b.id;
                return (
                  <article
                    key={b.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedId(b.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", b.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverId !== b.id) setDragOverId(b.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === b.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const src = draggedId || e.dataTransfer.getData("text/plain");
                      setDraggedId(null);
                      setDragOverId(null);
                      if (src) applyReorder(src, b.id);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`cms-banner-row ${editingId === b.id ? "editing" : ""} ${isDragging ? "is-dragging" : ""} ${isDragOver ? "is-drag-over" : ""}`}
                  >
                    <div className="cms-drag-handle" title="Seret untuk ubah urutan" aria-hidden="true">
                      <DotsSixVertical size={18} weight="bold" />
                    </div>
                    <div className="cms-banner-thumb">
                      <img src={b.imageUrlDesktop} alt={b.title} />
                    </div>
                    <div className="cms-banner-meta">
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                        <span className="cms-pos-chip">{BANNER_POSITION_META[b.position].shortLabel}</span>
                        <span className={`stock-badge ${liveNow ? "ok" : "warn"}`}>
                          {liveNow ? "Tayang" : b.isActive ? "Terjadwal" : "Nonaktif"}
                        </span>
                        <span style={{ fontSize: "0.72rem", color: "var(--netti-text-muted)", fontVariantNumeric: "tabular-nums" }}>
                          Urutan #{b.sortOrder}
                        </span>
                      </div>
                      <strong style={{ fontSize: "0.92rem", lineHeight: 1.3 }}>{b.title}</strong>
                      {b.subtitle && (
                        <p className="footer-muted" style={{ fontSize: "0.78rem", margin: 0 }}>
                          {b.subtitle}
                        </p>
                      )}
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: "0.74rem", color: "var(--netti-text-muted)", marginTop: 2 }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <ClockCountdown size={13} />
                          {formatScheduleLabel(b.startDate, b.endDate)}
                        </span>
                        <span>
                          {b.linkType}: <code>{b.linkUrl}</code>
                        </span>
                      </div>

                      <div className="cms-card-actions">
                        <button
                          type="button"
                          disabled={idx === 0 || reorderMutation.isPending}
                          onClick={() => moveBannerByOffset(b.id, -1)}
                          className="btn btn-outline"
                          style={{ padding: "5px 9px", fontSize: "0.76rem" }}
                          aria-label={`Naikkan urutan ${b.title}`}
                          title="Naikkan urutan"
                        >
                          <ArrowUp size={14} weight="bold" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filteredBanners.length - 1 || reorderMutation.isPending}
                          onClick={() => moveBannerByOffset(b.id, 1)}
                          className="btn btn-outline"
                          style={{ padding: "5px 9px", fontSize: "0.76rem" }}
                          aria-label={`Turunkan urutan ${b.title}`}
                          title="Turunkan urutan"
                        >
                          <ArrowDown size={14} weight="bold" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(b)}
                          className="btn btn-outline"
                          style={{ padding: "5px 14px", fontSize: "0.76rem" }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={toggleMutation.isPending}
                          onClick={() => toggleMutation.mutate({ id: b.id, isActive: !b.isActive })}
                          className="btn btn-soft"
                          style={{ padding: "5px 14px", fontSize: "0.76rem" }}
                        >
                          {b.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            if (window.confirm(`Hapus banner "${b.title}"?`)) {
                              deleteMutation.mutate(b.id);
                            }
                          }}
                          className="btn btn-outline btn-destructive-ghost"
                          aria-label={`Hapus ${b.title}`}
                        >
                          <Trash size={14} />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
