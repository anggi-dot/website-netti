export const REFERRAL_ALIAS_PATTERN = /^[a-z0-9_-]{3,32}$/;
export const REFERRAL_ORIGIN = "https://netti.id";

/**
 * Normalizes a partner alias before validation/link generation. Only lowercase
 * ASCII letters, digits, underscore, and hyphen survive; everything else
 * (including HTML/script characters, slashes, dots, spaces) is removed.
 */
export function sanitizeReferralAlias(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "";
  return raw
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

export function isValidReferralAlias(alias: string): boolean {
  return REFERRAL_ALIAS_PATTERN.test(alias);
}

/**
 * Builds the canonical referral link. Returns null when the sanitized alias is
 * too short/long so the UI can show a clear validation message.
 */
export function buildReferralLink(rawAlias: string | null | undefined): string | null {
  const alias = sanitizeReferralAlias(rawAlias);
  if (!isValidReferralAlias(alias)) return null;
  return `${REFERRAL_ORIGIN}/?ref=${encodeURIComponent(alias)}`;
}

export function sanitizeReferralQueryParam(raw: string | null | undefined): string {
  const alias = sanitizeReferralAlias(raw);
  return isValidReferralAlias(alias) ? alias : "";
}
