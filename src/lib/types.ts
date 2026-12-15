export type StockStatus = "AVAILABLE" | "LIMITED" | "OUT_OF_STOCK";

export type ShippingMethod = "REGULAR" | "INSTANT" | "PICKUP";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PACKING"
  | "READY_FOR_PICKUP"
  | "SHIPPED"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED";

export interface StorefrontImage {
  url: string;
  thumbUrl?: string | null;
  alt: string;
  isPrimary?: boolean;
}

export interface StorefrontVariant {
  skuCode: string;
  label: string;
  price: number;
  weightGrams: number;
  availableQty: number;
  stockStatus: StockStatus;
}

export interface StorefrontProductSummary {
  code: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  weightGrams: number;
  stockStatus: StockStatus;
  availableQty: number;
  isBundle: boolean;
  thumbnailUrl: string | null;
}

export interface StorefrontProductDetail extends StorefrontProductSummary {
  description: string | null;
  images: StorefrontImage[];
  variants: StorefrontVariant[];
  bundleComponents?: Array<{
    skuCode: string;
    name: string;
    qty: number;
  }>;
}

export interface StorefrontBanner {
  id: string;
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  imageUrl: string;
  targetUrl?: string | null;
}

export interface StorefrontLiveStream {
  isLive: boolean;
  platform: "TIKTOK" | "SHOPEE" | "INSTAGRAM" | "YOUTUBE";
  title: string;
  url: string;
  promoNote?: string | null;
  startedAt?: string | null;
}

export interface StorefrontStoreProfile {
  storeName: string;
  tagline?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  pickupHours?: string | null;
}

export interface StorefrontBrand {
  name: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  isFeatured?: boolean;
  sortOrder?: number;
}

export interface StorefrontPromoVoucher {
  id: string;
  code: string;
  name: string;
  type: "FREE_SHIPPING" | "VOUCHER_PCT" | "VOUCHER_RP";
  minSpendRp: number;
  maxSubsidyCapRp: number;
  discountValue: number;
  endDate?: string;
}

export interface StorefrontReferralProgram {
  commissionPct: number;
  cookieDays: number;
}

import type { WebsiteBannerDto } from "./banner-schema";

export type { WebsiteBannerDto };

export type WebsiteSectionType =
  | "HERO_BENTO"
  | "TRIPLE_BANNERS"
  | "SERVICE_STRIP"
  | "FLASH_SALE"
  | "CATEGORIES"
  | "BRANDS"
  | "EDITORIAL_SPOTLIGHT"
  | "PRODUCT_SHELF"
  | "CATEGORY_SHOWCASE"
  | "ACCOUNT_MEMBER"
  | "COMMUNITY_REFERRAL";

export type WebsiteSectionBgTheme =
  | "white"
  | "blush-peach"
  | "soft-lilac"
  | "soft-rose"
  | "cool-slate";

export interface WebsiteLayoutSection {
  id: string;
  type: WebsiteSectionType;
  title: string;
  subtitle?: string;
  badge?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  filterCategory?: string;
  filterBrand?: string;
  onlyBundle?: boolean;
  onlyNew?: boolean;
  bgTheme: WebsiteSectionBgTheme;
  isActive: boolean;
}

export interface WebsitePopupConfig {
  floatingTabEnabled: boolean;
  floatingTabLabel: string;
  floatingTabTitle: string;
  floatingTabBody: string;
  floatingTabVoucherCode: string;
  welcomeModalEnabled: boolean;
  welcomeModalBadge: string;
  welcomeModalTitle: string;
  welcomeModalBody: string;
  welcomeModalCtaLabel: string;
  welcomeModalCtaUrl: string;
  welcomeModalVoucherCode: string;
}

export interface StorefrontCatalogResponse {
  items: StorefrontProductSummary[];
  categories: string[];
  brands: StorefrontBrand[];
  banners: StorefrontBanner[];
  websiteBanners?: WebsiteBannerDto[];
  liveStream?: StorefrontLiveStream | null;
  layoutSections?: WebsiteLayoutSection[];
  popupConfig?: WebsitePopupConfig | null;
  promoVouchers?: StorefrontPromoVoucher[];
  referralProgram?: StorefrontReferralProgram | null;
  storeProfile?: StorefrontStoreProfile | null;
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  syncedAt: string;
}

export interface CartItem {
  productCode: string;
  skuCode: string;
  name: string;
  variantLabel: string;
  brand: string;
  price: number;
  weightGrams: number;
  qty: number;
  maxQty: number;
  thumbnailUrl: string | null;
}

export interface ShippingQuoteRequest {
  method: ShippingMethod;
  totalWeightGrams: number;
  destinationProvince?: string;
  destinationCity?: string;
  destinationDistrict?: string;
  destinationPostalCode?: string;
  destinationAddress?: string;
  destinationLatitude?: number;
  destinationLongitude?: number;
}

export interface ShippingQuoteOption {
  method: ShippingMethod;
  courierCode: string;
  serviceName: string;
  cost: number;
  estimatedDays: string;
}

export interface ShippingQuoteResponse {
  options: ShippingQuoteOption[];
}

export interface CreateOrderRequest {
  requestId: string;
  customer: {
    name: string;
    whatsapp: string;
    address: string;
    city?: string;
    postalCode?: string;
    notes?: string;
  };
  shipping: {
    method: ShippingMethod;
    courierCode?: string;
    serviceName?: string;
    cost: number;
    destinationLatitude?: number;
    destinationLongitude?: number;
  };
  voucherCode?: string;
  referralAlias?: string;
  legalConsent?: {
    termsAccepted: true;
    privacyAccepted: true;
    marketingOptIn: boolean;
    policyVersion: string;
  };
  items: Array<{
    skuCode: string;
    qty: number;
  }>;
}

export interface CreateOrderResponse {
  orderNo: string;
  status: OrderStatus;
  subtotalAmount?: number;
  discountAmount?: number;
  shippingCost?: number;
  totalAmount: number;
  snapToken?: string | null;
  paymentUrl?: string | null;
  paymentExpiresAt?: string | null;
  sandboxMode?: boolean;
  legalAcceptanceIds?: string[];
}

export interface OrderTrackingResponse {
  orderNo: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  shippingMethod: ShippingMethod;
  courierName?: string | null;
  trackingNumber?: string | null;
  totalAmount: number;
  items: Array<{
    name: string;
    variantLabel?: string | null;
    qty: number;
    unitPrice: number;
  }>;
}
