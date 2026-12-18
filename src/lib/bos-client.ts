import crypto from "crypto";
import type {
  CreateOrderRequest,
  CreateOrderResponse,
  OrderTrackingResponse,
  ShippingQuoteRequest,
  ShippingQuoteResponse,
  StockStatus,
  StorefrontBanner,
  StorefrontCatalogResponse,
  StorefrontImage,
  StorefrontLiveStream,
  StorefrontProductDetail,
  StorefrontProductSummary,
  StorefrontPromoVoucher,
  StorefrontReferralProgram,
  StorefrontStoreProfile,
  StorefrontVariant,
  WebsiteBannerDto,
  WebsiteLayoutSection,
  WebsitePopupConfig,
} from "./types";
import { WEBSITE_BANNER_LINK_TYPES, WEBSITE_BANNER_POSITIONS } from "./banner-schema";

export type BosErrorCode =
  | "NOT_CONFIGURED"
  | "UNREACHABLE"
  | "HTTP_ERROR"
  | "INVALID_RESPONSE";

export class BosConnectorError extends Error {
  readonly code: BosErrorCode;
  readonly status: number;

  constructor(code: BosErrorCode, message: string, status = 503) {
    super(message);
    this.name = "BosConnectorError";
    this.code = code;
    this.status = status;
  }
}

interface BosConfig {
  baseUrl: string;
  apiKey: string;
  hmacSecret: string;
}

function getBosConfig(): BosConfig {
  const baseUrl = process.env.NETTI_BOS_API_URL?.trim().replace(/\/+$/, "") ?? "";
  const apiKey = process.env.NETTI_BOS_API_KEY?.trim() ?? "";
  const hmacSecret = process.env.NETTI_BOS_HMAC_SECRET?.trim() ?? "";

  if (!baseUrl || !apiKey || apiKey === "change-me-storefront-key") {
    throw new BosConnectorError(
      "NOT_CONFIGURED",
      "Koneksi Website Connector ke Netti BOS belum dikonfigurasi.",
      503,
    );
  }

  return { baseUrl, apiKey, hmacSecret };
}

function buildHmacSignature(secret: string, timestamp: string, rawBody: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
}

async function bosFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    idempotencyKey?: string;
    revalidateSeconds?: number;
    signRequest?: boolean;
    timeoutMs?: number;
  } = {},
): Promise<T> {
  const config = getBosConfig();
  const method = options.method ?? "GET";
  const rawBody = options.body !== undefined ? JSON.stringify(options.body) : "";
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Storefront-Key": config.apiKey,
  };

  if (method === "POST" || method === "PATCH") {
    headers["Content-Type"] = "application/json";
  }

  if (options.signRequest) {
    if (!config.hmacSecret || config.hmacSecret === "change-me-hmac-secret") {
      throw new BosConnectorError(
        "NOT_CONFIGURED",
        "HMAC secret Website Connector belum dikonfigurasi.",
        503,
      );
    }
    const timestamp = Math.floor(Date.now() / 1000).toString();
    headers["X-Storefront-Timestamp"] = timestamp;
    headers["X-Storefront-Signature"] = buildHmacSignature(
      config.hmacSecret,
      timestamp,
      rawBody,
    );
  }

  if (options.idempotencyKey) {
    headers["X-Idempotency-Key"] = options.idempotencyKey;
  }

  const controller = new AbortController();
  const configuredTimeout = Number(process.env.NETTI_BOS_TIMEOUT_MS);
  const defaultTimeout = process.env.NODE_ENV === "production" ? 9000 : 15000;
  const timeoutMs =
    typeof options.timeoutMs === "number" && options.timeoutMs >= 1000
      ? options.timeoutMs
      : Number.isFinite(configuredTimeout) && configuredTimeout >= 1000
        ? configuredTimeout
        : defaultTimeout;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${config.baseUrl}${path}`, {
      method,
      headers,
      body: method === "POST" || method === "PATCH" ? rawBody : undefined,
      signal: controller.signal,
      ...(method === "GET" && typeof options.revalidateSeconds === "number" && options.revalidateSeconds > 0
        ? { next: { revalidate: options.revalidateSeconds } }
        : { cache: "no-store" }),
    });

    if (!response.ok) {
      let detail = `Netti BOS mengembalikan status ${response.status}.`;
      try {
        const errJson = (await response.json()) as { error?: string; message?: string };
        detail = errJson.message || errJson.error || detail;
      } catch {
        // ignore non-json error body
      }
      throw new BosConnectorError("HTTP_ERROR", detail, response.status);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof BosConnectorError) {
      throw err;
    }
    throw new BosConnectorError(
      "UNREACHABLE",
      "Tidak dapat terhubung ke server katalog Netti BOS saat ini.",
      503,
    );
  } finally {
    clearTimeout(timeout);
  }
}

// Explicit DTO mappers — Zero HPP / Zero Margin / Zero Supplier leak guard.
function normalizeStockStatus(value: unknown, qty: number): StockStatus {
  if (value === "AVAILABLE" || value === "LIMITED" || value === "OUT_OF_STOCK") {
    return value;
  }
  if (qty <= 0) return "OUT_OF_STOCK";
  if (qty <= 3) return "LIMITED";
  return "AVAILABLE";
}

function mapProductSummary(raw: Record<string, unknown>): StorefrontProductSummary {
  const availableQty = Math.max(0, Number(raw.availableQty ?? 0) || 0);
  return {
    code: String(raw.code ?? ""),
    name: String(raw.name ?? ""),
    brand: String(raw.brand ?? ""),
    category: String(raw.category ?? ""),
    price: Math.max(0, Number(raw.price ?? 0) || 0),
    weightGrams: Math.max(0, Number(raw.weightGrams ?? 0) || 0),
    availableQty,
    stockStatus: normalizeStockStatus(raw.stockStatus, availableQty),
    isBundle: Boolean(raw.isBundle),
    thumbnailUrl: typeof raw.thumbnailUrl === "string" ? raw.thumbnailUrl : null,
  };
}

function mapProductDetail(raw: Record<string, unknown>): StorefrontProductDetail {
  const summary = mapProductSummary(raw);
  const rawImages = Array.isArray(raw.images) ? raw.images : [];
  const images: StorefrontImage[] = rawImages
    .filter((img): img is Record<string, unknown> => Boolean(img && typeof img === "object"))
    .map((img) => ({
      url: String(img.url ?? ""),
      thumbUrl: typeof img.thumbUrl === "string" ? img.thumbUrl : null,
      alt: String(img.alt ?? summary.name),
      isPrimary: Boolean(img.isPrimary),
    }))
    .filter((img) => img.url.length > 0);

  const rawVariants = Array.isArray(raw.variants) ? raw.variants : [];
  const variants: StorefrontVariant[] = rawVariants
    .filter((v): v is Record<string, unknown> => Boolean(v && typeof v === "object"))
    .map((v) => {
      const qty = Math.max(0, Number(v.availableQty ?? 0) || 0);
      return {
        skuCode: String(v.skuCode ?? summary.code),
        label: String(v.label ?? "Standar"),
        price: Math.max(0, Number(v.price ?? summary.price) || 0),
        weightGrams: Math.max(0, Number(v.weightGrams ?? summary.weightGrams) || 0),
        availableQty: qty,
        stockStatus: normalizeStockStatus(v.stockStatus, qty),
      };
    });

  const rawComponents = Array.isArray(raw.bundleComponents) ? raw.bundleComponents : undefined;
  const bundleComponents = rawComponents
    ?.filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
    .map((c) => ({
      skuCode: String(c.skuCode ?? ""),
      name: String(c.name ?? ""),
      qty: Math.max(1, Number(c.qty ?? 1) || 1),
    }));

  return {
    ...summary,
    description: typeof raw.description === "string" ? raw.description : null,
    images,
    variants,
    bundleComponents,
  };
}

export interface CatalogQuery {
  q?: string;
  category?: string;
  brand?: string;
  inStockOnly?: boolean;
  bundleOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

function buildCatalogQueryString(query: CatalogQuery = {}): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.category) params.set("category", query.category);
  if (query.brand) params.set("brand", query.brand);
  if (query.inStockOnly) params.set("inStockOnly", "true");
  if (query.bundleOnly) params.set("bundle", "true");
  if (typeof query.minPrice === "number") params.set("minPrice", String(query.minPrice));
  if (typeof query.maxPrice === "number") params.set("maxPrice", String(query.maxPrice));
  return params.toString();
}

async function fetchStorefrontCatalogFromBos(
  query: CatalogQuery = {},
): Promise<StorefrontCatalogResponse> {
  const qs = buildCatalogQueryString(query);
  const raw = await bosFetch<Record<string, unknown>>(
    `/api/storefront/catalog${qs ? `?${qs}` : ""}`,
    {
      method: "GET",
      revalidateSeconds: CATALOG_REVALIDATE_SECONDS,
      timeoutMs: 8000,
    },
  );

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .filter((i): i is Record<string, unknown> => Boolean(i && typeof i === "object"))
    .map(mapProductSummary);

  const rawBanners = Array.isArray(raw.banners) ? raw.banners : [];
  const banners: StorefrontBanner[] = rawBanners
    .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === "object"))
    .map((b) => ({
      id: String(b.id ?? ""),
      title: String(b.title ?? ""),
      subtitle: typeof b.subtitle === "string" ? b.subtitle : null,
      ctaLabel: typeof b.ctaLabel === "string" ? b.ctaLabel : null,
      imageUrl: String(b.imageUrl ?? ""),
      targetUrl: typeof b.targetUrl === "string" ? b.targetUrl : null,
    }))
    .filter((b) => b.title.length > 0 || b.imageUrl.length > 0);

  const rawWebsiteBanners = Array.isArray(raw.websiteBanners) ? raw.websiteBanners : [];
  const websiteBanners: WebsiteBannerDto[] = rawWebsiteBanners
    .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === "object"))
    .map(mapWebsiteBannerDto)
    .filter((b) => b.id.length > 0 && b.title.length > 0);

  const rawLive = raw.liveStream && typeof raw.liveStream === "object"
    ? (raw.liveStream as Record<string, unknown>)
    : null;
  const livePlatformRaw = typeof rawLive?.platform === "string" ? rawLive.platform.toUpperCase() : "TIKTOK";
  const liveStream: StorefrontLiveStream | null = rawLive
    ? {
        isLive: Boolean(rawLive.isLive),
        platform:
          livePlatformRaw === "SHOPEE" || livePlatformRaw === "INSTAGRAM" || livePlatformRaw === "YOUTUBE"
            ? livePlatformRaw
            : "TIKTOK",
        title: typeof rawLive.title === "string" ? rawLive.title : "",
        url: typeof rawLive.url === "string" ? rawLive.url : "",
        promoNote: typeof rawLive.promoNote === "string" ? rawLive.promoNote : null,
        startedAt: typeof rawLive.startedAt === "string" ? rawLive.startedAt : null,
      }
    : null;

  const rawPromos = Array.isArray(raw.promoVouchers) ? raw.promoVouchers : [];
  const promoVouchers: StorefrontPromoVoucher[] = rawPromos
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === "object"))
    .map((p) => {
      const t = String(p.type ?? "FREE_SHIPPING");
      return {
        id: String(p.id ?? ""),
        code: String(p.code ?? ""),
        name: String(p.name ?? ""),
        type: (t === "VOUCHER_PCT" || t === "VOUCHER_RP" ? t : "FREE_SHIPPING") as StorefrontPromoVoucher["type"],
        minSpendRp: Math.max(0, Number(p.minSpendRp ?? 0) || 0),
        maxSubsidyCapRp: Math.max(0, Number(p.maxSubsidyCapRp ?? 0) || 0),
        discountValue: Math.max(0, Number(p.discountValue ?? 0) || 0),
        endDate: typeof p.endDate === "string" ? p.endDate : undefined,
      };
    })
    .filter((p) => p.code.length > 0);

  const rawRef = raw.referralProgram && typeof raw.referralProgram === "object"
    ? (raw.referralProgram as Record<string, unknown>)
    : null;
  const referralProgram: StorefrontReferralProgram | null = rawRef
    ? {
        commissionPct: Math.max(0, Number(rawRef.commissionPct ?? 2) || 2),
        cookieDays: Math.max(1, Number(rawRef.cookieDays ?? 14) || 14),
      }
    : null;

  const rawProfile = raw.storeProfile && typeof raw.storeProfile === "object"
    ? (raw.storeProfile as Record<string, unknown>)
    : null;
  const storeProfile: StorefrontStoreProfile | null = rawProfile
    ? {
        storeName: String(rawProfile.storeName ?? "Baby Shop by Netti"),
        tagline: typeof rawProfile.tagline === "string" ? rawProfile.tagline : null,
        address: typeof rawProfile.address === "string" ? rawProfile.address : null,
        phone: typeof rawProfile.phone === "string" ? rawProfile.phone : null,
        email: typeof rawProfile.email === "string" ? rawProfile.email : null,
      }
    : null;

  const rawBrands = Array.isArray(raw.brands) ? raw.brands : [];
  const brands = rawBrands
    .map((b) => {
      if (typeof b === "string") {
        return { name: b, logoUrl: null, bannerUrl: null, isFeatured: false, sortOrder: 999 };
      }
      if (b && typeof b === "object") {
        const obj = b as Record<string, unknown>;
        return {
          name: String(obj.name ?? ""),
          logoUrl: typeof obj.logoUrl === "string" ? obj.logoUrl : null,
          bannerUrl: typeof obj.bannerUrl === "string" ? obj.bannerUrl : null,
          isFeatured: Boolean(obj.isFeatured),
          sortOrder: typeof obj.sortOrder === "number" ? obj.sortOrder : 999,
        };
      }
      return null;
    })
    .filter((b): b is NonNullable<typeof b> => Boolean(b && b.name.length > 0));

  const layoutSections = Array.isArray(raw.layoutSections)
    ? (raw.layoutSections as WebsiteLayoutSection[])
    : undefined;

  const popupConfig =
    raw.popupConfig && typeof raw.popupConfig === "object"
      ? (raw.popupConfig as WebsitePopupConfig)
      : null;

  return {
    items,
    categories: Array.isArray(raw.categories) ? raw.categories.map(String) : [],
    brands,
    banners,
    websiteBanners,
    liveStream,
    layoutSections,
    popupConfig,
    promoVouchers,
    referralProgram,
    storeProfile,
    total: Number(raw.total ?? items.length) || items.length,
    page: typeof raw.page === "number" ? raw.page : undefined,
    limit: typeof raw.limit === "number" ? raw.limit : undefined,
    totalPages: typeof raw.totalPages === "number" ? raw.totalPages : undefined,
    syncedAt: typeof raw.syncedAt === "string" ? raw.syncedAt : new Date().toISOString(),
  };
}

const CATALOG_REVALIDATE_SECONDS = 15;
const CATALOG_CACHE_TTL_MS = 15_000;
const CATALOG_CACHE_MAX_ENTRIES = 100;

interface CatalogCacheEntry {
  expiresAt: number;
  data: StorefrontCatalogResponse;
}

const catalogCache = new Map<string, CatalogCacheEntry>();
const catalogInFlight = new Map<string, Promise<StorefrontCatalogResponse>>();

/**
 * Per-filter TTL + in-flight dedupe for catalog reads. This absorbs repeated
 * filter/pagination requests for 15 seconds and shares concurrent identical
 * requests instead of pulling the full BOS catalog each time. Callers still
 * receive the complete BOS catalog response; pagination stays local.
 */
export async function fetchStorefrontCatalog(
  query: CatalogQuery = {},
): Promise<StorefrontCatalogResponse> {
  const key = buildCatalogQueryString(query) || "__all__";
  const now = Date.now();
  const cached = catalogCache.get(key);
  if (cached && cached.expiresAt > now) return cached.data;
  if (cached) catalogCache.delete(key);

  const pending = catalogInFlight.get(key);
  if (pending) return pending;

  const request = fetchStorefrontCatalogFromBos(query)
    .then((data) => {
      catalogCache.set(key, { expiresAt: Date.now() + CATALOG_CACHE_TTL_MS, data });
      if (catalogCache.size > CATALOG_CACHE_MAX_ENTRIES) {
        const oldestKey = catalogCache.keys().next().value;
        if (oldestKey !== undefined) catalogCache.delete(oldestKey);
      }
      return data;
    })
    .finally(() => {
      catalogInFlight.delete(key);
    });

  catalogInFlight.set(key, request);
  return request;
}

export async function fetchStorefrontProduct(
  code: string,
): Promise<StorefrontProductDetail> {
  const raw = await bosFetch<Record<string, unknown>>(
    `/api/storefront/products/${encodeURIComponent(code)}`,
    { method: "GET", timeoutMs: 6000 },
  );
  return mapProductDetail(raw);
}

export async function fetchShippingQuote(
  payload: ShippingQuoteRequest,
): Promise<ShippingQuoteResponse> {
  return bosFetch<ShippingQuoteResponse>("/api/storefront/shipping/quote", {
    method: "POST",
    body: payload,
    signRequest: true,
    timeoutMs: 8000,
  });
}

export async function createStorefrontOrder(
  payload: CreateOrderRequest,
): Promise<CreateOrderResponse> {
  return bosFetch<CreateOrderResponse>("/api/storefront/orders", {
    method: "POST",
    body: payload,
    signRequest: true,
    idempotencyKey: payload.requestId,
    timeoutMs: 12000,
  });
}

export async function fetchOrderTracking(
  orderNo: string,
  phoneLast4: string,
): Promise<OrderTrackingResponse> {
  const params = new URLSearchParams({ phoneLast4 });
  return bosFetch<OrderTrackingResponse>(
    `/api/storefront/orders/${encodeURIComponent(orderNo)}?${params.toString()}`,
    { method: "GET", timeoutMs: 6000 },
  );
}

function mapWebsiteBannerDto(raw: Record<string, unknown>): WebsiteBannerDto {
  const posRaw = String(raw.position ?? "HERO_SLIDER");
  const pos = (WEBSITE_BANNER_POSITIONS as readonly string[]).includes(posRaw)
    ? (posRaw as WebsiteBannerDto["position"])
    : "HERO_SLIDER";
  const linkTypeRaw = String(raw.linkType ?? "INTERNAL");
  const linkType = (WEBSITE_BANNER_LINK_TYPES as readonly string[]).includes(linkTypeRaw)
    ? (linkTypeRaw as WebsiteBannerDto["linkType"])
    : "INTERNAL";

  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    subtitle: typeof raw.subtitle === "string" ? raw.subtitle : null,
    ctaLabel: typeof raw.ctaLabel === "string" ? raw.ctaLabel : null,
    position: pos,
    imageUrlDesktop: String(raw.imageUrlDesktop ?? ""),
    imageUrlMobile: String(raw.imageUrlMobile ?? ""),
    linkUrl: String(raw.linkUrl ?? "/katalog"),
    linkType,
    isActive: raw.isActive !== false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 0,
    startDate: typeof raw.startDate === "string" ? raw.startDate : null,
    endDate: typeof raw.endDate === "string" ? raw.endDate : null,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
  };
}

export async function fetchAdminBanners(includeInactive = true): Promise<WebsiteBannerDto[]> {
  const raw = await bosFetch<{ banners?: unknown[] }>(
    `/api/storefront/banners${includeInactive ? "?includeInactive=true" : ""}`,
    { method: "GET" },
  );
  const list = Array.isArray(raw.banners) ? raw.banners : [];
  return list
    .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === "object"))
    .map(mapWebsiteBannerDto);
}

export async function createAdminBanner(payload: Record<string, unknown>): Promise<WebsiteBannerDto> {
  const raw = await bosFetch<{ banner: Record<string, unknown> }>("/api/storefront/banners", {
    method: "POST",
    body: payload,
  });
  return mapWebsiteBannerDto(raw.banner ?? {});
}

export async function updateAdminBanner(
  id: string,
  payload: Record<string, unknown>,
): Promise<WebsiteBannerDto> {
  const raw = await bosFetch<{ banner: Record<string, unknown> }>(
    `/api/storefront/banners/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
  return mapWebsiteBannerDto(raw.banner ?? {});
}

export async function deleteAdminBanner(id: string): Promise<{ deletedId: string }> {
  return bosFetch<{ deletedId: string }>(`/api/storefront/banners/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export interface RecordLegalAcceptancesPayload {
  userId?: string;
  orderId?: string;
  entries: Array<{
    policyType:
      | "PRIVACY_POLICY"
      | "TERMS"
      | "REFUND_POLICY"
      | "MARKETING_OPT_IN"
      | "MARKETING_OPT_OUT"
      | "COOKIE_CONSENT";
    policyVersion: string;
  }>;
  contextSummary: Record<string, string | number | boolean | null>;
}

export async function recordStorefrontLegalAcceptances(
  payload: RecordLegalAcceptancesPayload,
): Promise<{
  ok: boolean;
  records: Array<{
    id: string;
    policyType: string;
    policyVersion: string;
    acceptedAt: string;
  }>;
}> {
  return bosFetch("/api/storefront/legal-acceptances", {
    method: "POST",
    body: payload,
    signRequest: true,
  });
}
