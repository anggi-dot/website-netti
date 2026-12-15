import { z } from "zod";
import { LEGAL_POLICY_VERSION } from "./legal-config";
import { normalizeReferralAlias, normalizeVoucherCode } from "./security";

// All regexes below are strictly linear-time (no nested quantifiers -> ReDoS-safe)
export const SAFE_WA_REGEX = /^(?:\+?62|0)8\d{7,13}$/;
export const SAFE_EMAIL_REGEX = /^[^\s@]{1,64}@[^\s@]{1,120}\.[A-Za-z]{2,24}$/;
export const SAFE_POSTAL_REGEX = /^\d{5}$/;
export const SAFE_VOUCHER_REGEX = /^[A-Z0-9_-]{4,24}$/;
export const SAFE_REFERRAL_REGEX = /^[a-z0-9_-]{3,32}$/;
export const SAFE_SKU_CODE_REGEX = /^[A-Za-z0-9_-]{2,48}$/;
export const SAFE_ORDER_NO_REGEX = /^[A-Za-z0-9_-]{4,40}$/;
export const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9_-]{8,80}$/;

function normalizePhoneInput(raw: string): string {
  return raw.replace(/[\s().-]/g, "").trim();
}

export const checkoutLegalConsentSchema = z
  .object({
    termsAccepted: z.literal(true, {
      message: "Anda wajib menyetujui Syarat & Ketentuan terlebih dahulu.",
    }),
    privacyAccepted: z.literal(true, {
      message: "Anda wajib menyetujui Kebijakan Privasi terlebih dahulu.",
    }),
    marketingOptIn: z.boolean().optional().default(false),
    policyVersion: z
      .string()
      .trim()
      .min(2)
      .max(32)
      .optional()
      .default(LEGAL_POLICY_VERSION),
  })
  .strict();

/**
 * Strict server-side Checkout schema.
 * Deliberately does NOT accept client-supplied prices, discounts, totals, points, or commission.
 * All monetary amounts are authoritative on Netti BOS server.
 */
export const createOrderRequestSchema = z
  .object({
    requestId: z
      .string()
      .trim()
      .regex(SAFE_REQUEST_ID_REGEX, "requestId idempoten harus 8–80 karakter alfanumerik."),
    customer: z
      .object({
        name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(100),
        whatsapp: z
          .string()
          .trim()
          .transform(normalizePhoneInput)
          .refine(
            (v) => SAFE_WA_REGEX.test(v),
            "Nomor WhatsApp Indonesia tidak valid (contoh: 081234567890).",
          ),
        address: z.string().trim().max(400).optional().default(""),
        city: z.string().trim().max(100).optional(),
        postalCode: z
          .string()
          .trim()
          .optional()
          .refine((v) => !v || SAFE_POSTAL_REGEX.test(v), "Kode pos harus 5 digit angka."),
        notes: z.string().trim().max(260).optional(),
      })
      .strict(),
    shipping: z
      .object({
        method: z.enum(["REGULAR", "INSTANT", "PICKUP"]),
        courierCode: z.string().trim().min(1).max(40),
        serviceName: z.string().trim().min(1).max(120),
        cost: z.number().finite().min(0).max(5_000_000),
        destinationLatitude: z.number().finite().min(-90).max(90).optional(),
        destinationLongitude: z.number().finite().min(-180).max(180).optional(),
      })
      .strict(),
    voucherCode: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? normalizeVoucherCode(v) : undefined))
      .refine((v) => !v || SAFE_VOUCHER_REGEX.test(v), "Kode voucher harus 4–24 huruf/angka."),
    referralAlias: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? normalizeReferralAlias(v) : undefined))
      .refine((v) => !v || SAFE_REFERRAL_REGEX.test(v), "Alias mitra tidak valid."),
    items: z
      .array(
        z
          .object({
            skuCode: z.string().trim().regex(SAFE_SKU_CODE_REGEX, "Kode SKU tidak valid."),
            qty: z.number().int().min(1, "Jumlah minimal 1.").max(99, "Jumlah maksimal 99 per SKU."),
          })
          .strict(),
      )
      .min(1, "Keranjang belanja tidak boleh kosong.")
      .max(50, "Maksimal 50 jenis item per pesanan."),
    legalConsent: checkoutLegalConsentSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.shipping.method !== "PICKUP" && data.customer.address.trim().length < 5) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customer", "address"],
        message: "Alamat pengiriman lengkap (minimal 5 karakter) wajib diisi untuk kurir.",
      });
    }
    if (data.shipping.method === "PICKUP" && data.shipping.cost !== 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["shipping", "cost"],
        message: "Biaya pengiriman Store Pickup wajib Rp 0.",
      });
    }
  });

export const shippingQuoteRequestSchema = z
  .object({
    method: z.enum(["REGULAR", "INSTANT", "PICKUP"]),
    totalWeightGrams: z.number().finite().int().min(1).max(100_000),
    destinationCity: z.string().trim().max(100).optional(),
    destinationPostalCode: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || SAFE_POSTAL_REGEX.test(v), "Kode pos harus 5 digit angka."),
    destinationAddress: z.string().trim().max(400).optional(),
    destinationLatitude: z.number().finite().min(-90).max(90).optional(),
    destinationLongitude: z.number().finite().min(-180).max(180).optional(),
  })
  .strict();

export const simulatePaymentRequestSchema = z
  .object({
    orderNo: z.string().trim().regex(SAFE_ORDER_NO_REGEX, "Nomor pesanan tidak valid."),
    totalAmount: z.number().finite().positive().max(100_000_000),
    action: z.enum(["PAID", "EXPIRED"]),
  })
  .strict();

export const referralTrackRequestSchema = z
  .object({
    alias: z
      .string()
      .trim()
      .transform(normalizeReferralAlias)
      .refine((v) => SAFE_REFERRAL_REGEX.test(v), "Alias mitra harus 3–32 karakter (a-z, 0-9, -, _)."),
  })
  .strict();

export const voucherValidateRequestSchema = z
  .object({
    code: z
      .string()
      .trim()
      .transform(normalizeVoucherCode)
      .refine((v) => SAFE_VOUCHER_REGEX.test(v), "Kode voucher harus 4–24 karakter (A-Z, 0-9, -, _)."),
    subtotal: z.number().finite().min(0).max(500_000_000),
  })
  .strict();

export const accountRegistrationRequestSchema = z
  .object({
    action: z.literal("REGISTER"),
    name: z.string().trim().min(2, "Nama lengkap minimal 2 karakter.").max(100),
    whatsapp: z
      .string()
      .trim()
      .transform(normalizePhoneInput)
      .refine(
        (v) => SAFE_WA_REGEX.test(v),
        "Nomor WhatsApp Indonesia tidak valid (contoh: 081234567890).",
      ),
    email: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.toLowerCase() : undefined))
      .refine((v) => !v || SAFE_EMAIL_REGEX.test(v), "Format email tidak valid."),
    termsAccepted: z.literal(true, {
      message: "Anda wajib menyetujui Syarat & Ketentuan.",
    }),
    privacyAccepted: z.literal(true, {
      message: "Anda wajib menyetujui Kebijakan Privasi.",
    }),
    marketingOptIn: z.boolean().optional().default(false),
    policyVersion: z
      .string()
      .trim()
      .min(2)
      .max(32)
      .optional()
      .default(LEGAL_POLICY_VERSION),
  })
  .strict();

export const marketingUnsubscribeRequestSchema = z
  .object({
    action: z.literal("UNSUBSCRIBE"),
    contact: z
      .string()
      .trim()
      .min(5, "Masukkan nomor WhatsApp atau email yang terdaftar.")
      .max(160)
      .refine((val) => {
        const cleanedPhone = normalizePhoneInput(val);
        return SAFE_WA_REGEX.test(cleanedPhone) || SAFE_EMAIL_REGEX.test(val.toLowerCase());
      }, "Masukkan nomor WhatsApp Indonesia (08xxx) atau alamat email yang valid."),
    reason: z.string().trim().max(240).optional(),
  })
  .strict();
