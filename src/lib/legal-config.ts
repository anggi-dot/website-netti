export const LEGAL_POLICY_VERSION = "2026-12-v1";

export const LEGAL_POLICY_LAST_UPDATED = "14 Desember 2026";

export const DEFAULT_PICKUP_LOCATION_NAME = "Playforia Lantai 2 (Baby Shop by Netti)";

export type LegalPolicyType =
  | "PRIVACY_POLICY"
  | "TERMS"
  | "REFUND_POLICY"
  | "MARKETING_OPT_IN"
  | "MARKETING_OPT_OUT"
  | "COOKIE_CONSENT";

export interface BusinessIdentity {
  brandName: string;
  legalEntityName: string;
  registrationNo: string;
  address: string;
  cityProvince: string;
  whatsappDisplay: string;
  whatsappLink: string;
  supportEmail: string;
  dpoEmail: string;
  storeHours: string;
  instantCutoff: string;
  pickupHours: string;
  pickupLocationName: string;
  domain: string;
}

/**
 * True only when a human-configured public value is present. Placeholders like
 * "[Alamat ...]" or "Isi via NEXT_PUBLIC_..." must never be shown as real data.
 */
export function isConfiguredBusinessValue(value: string | null | undefined): boolean {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 && !trimmed.startsWith("[") && !trimmed.includes("NEXT_PUBLIC_");
}

function cleanPhoneForWa(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  return digits || "6281200000000";
}

export function getBusinessIdentity(): BusinessIdentity {
  const whatsappDisplay =
    process.env.NEXT_PUBLIC_STORE_WHATSAPP || "+62 812-0000-0000 (Isi via NEXT_PUBLIC_STORE_WHATSAPP)";
  const rawWa = process.env.NEXT_PUBLIC_STORE_WHATSAPP || "081200000000";

  return {
    brandName: process.env.NEXT_PUBLIC_STORE_BRAND_NAME || "Baby Shop by Netti",
    legalEntityName:
      process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME ||
      "[Nama Badan Usaha / CV / PT Baby Shop by Netti — atur via NEXT_PUBLIC_LEGAL_ENTITY_NAME]",
    registrationNo:
      process.env.NEXT_PUBLIC_LEGAL_NIB ||
      "[Nomor NIB / TDUP / NPWP Usaha — atur via NEXT_PUBLIC_LEGAL_NIB]",
    address:
      process.env.NEXT_PUBLIC_STORE_ADDRESS ||
      "[Alamat Lengkap Toko Fisik Baby Shop by Netti — atur via NEXT_PUBLIC_STORE_ADDRESS]",
    cityProvince:
      process.env.NEXT_PUBLIC_STORE_CITY || "Indonesia",
    whatsappDisplay,
    whatsappLink: `https://wa.me/${cleanPhoneForWa(rawWa)}`,
    supportEmail:
      process.env.NEXT_PUBLIC_STORE_EMAIL || "cs@netti.id",
    dpoEmail:
      process.env.NEXT_PUBLIC_DPO_EMAIL ||
      process.env.NEXT_PUBLIC_STORE_EMAIL ||
      "privasi@netti.id",
    storeHours:
      process.env.NEXT_PUBLIC_STORE_HOURS || "Setiap Hari, 09.00–21.00 WIB",
    instantCutoff:
      process.env.NEXT_PUBLIC_STORE_INSTANT_CUTOFF || "Kirim Instan s/d 19.00 WIB",
    pickupHours:
      process.env.NEXT_PUBLIC_STORE_PICKUP_HOURS || "Setiap Hari, 09.00–20.00 WIB",
    pickupLocationName: DEFAULT_PICKUP_LOCATION_NAME,
    domain: process.env.NEXT_PUBLIC_STORE_DOMAIN || "netti.id",
  };
}

export function getPickupServiceLabel(
  biz: Pick<BusinessIdentity, "pickupLocationName"> = getBusinessIdentity(),
): string {
  const location = biz.pickupLocationName.trim() || DEFAULT_PICKUP_LOCATION_NAME;
  return `Ambil di Toko — ${location}`;
}

export function buildPickupOrderAddress(
  biz: Pick<BusinessIdentity, "pickupLocationName" | "address"> = getBusinessIdentity(),
): string {
  const location = biz.pickupLocationName.trim() || DEFAULT_PICKUP_LOCATION_NAME;
  const streetAddress = isConfiguredBusinessValue(biz.address) ? biz.address.trim() : "";

  return streetAddress
    ? `Ambil di Toko (Store Pickup) — ${location}, ${streetAddress}`
    : `Ambil di Toko (Store Pickup) — ${location}`;
}
