import { LEGAL_POLICY_VERSION } from "./legal-config";

export type ConsentCategory = "essential" | "analytics" | "marketing";

export interface ConsentPreferences {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string | null;
  policyVersion: string;
  decided: boolean;
}

export const CONSENT_STORAGE_KEY = "netti_cookie_consent_v1";
export const CONSENT_COOKIE_NAME = "netti_consent_v1";
export const CONSENT_POLICY_VERSION = LEGAL_POLICY_VERSION;

export const DEFAULT_CONSENT_PREFERENCES: ConsentPreferences = {
  essential: true,
  analytics: false,
  marketing: false,
  updatedAt: null,
  policyVersion: CONSENT_POLICY_VERSION,
  decided: false,
};

type ConsentListener = (prefs: ConsentPreferences) => void;
const listeners = new Set<ConsentListener>();

function notifyListeners(prefs: ConsentPreferences) {
  for (const listener of listeners) {
    try {
      listener(prefs);
    } catch {
      // Never break consent update flow due to subscriber error
    }
  }
}

/**
 * Parses raw stored consent JSON defensively.
 * Forces essential=true, rejects outdated policy versions, and defaults non-essential to false.
 */
export function parseStoredConsent(raw: string | null | undefined): ConsentPreferences {
  if (!raw || raw.length > 2048) {
    return { ...DEFAULT_CONSENT_PREFERENCES };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_CONSENT_PREFERENCES };
    }
    const obj = parsed as Record<string, unknown>;
    if (
      Object.prototype.hasOwnProperty.call(obj, "__proto__") ||
      Object.prototype.hasOwnProperty.call(obj, "constructor") ||
      Object.prototype.hasOwnProperty.call(obj, "prototype")
    ) {
      return { ...DEFAULT_CONSENT_PREFERENCES };
    }

    const storedVersion = typeof obj.policyVersion === "string" ? obj.policyVersion : "";
    if (storedVersion !== CONSENT_POLICY_VERSION) {
      // Policy version changed -> require fresh opt-in while keeping non-essential blocked
      return { ...DEFAULT_CONSENT_PREFERENCES };
    }

    const updatedAt =
      typeof obj.updatedAt === "string" && !Number.isNaN(Date.parse(obj.updatedAt))
        ? obj.updatedAt
        : null;

    const decided = obj.decided === true && updatedAt !== null;

    return {
      essential: true,
      analytics: decided && obj.analytics === true,
      marketing: decided && obj.marketing === true,
      updatedAt,
      policyVersion: CONSENT_POLICY_VERSION,
      decided,
    };
  } catch {
    return { ...DEFAULT_CONSENT_PREFERENCES };
  }
}

export function getConsentPreferences(): ConsentPreferences {
  if (typeof window === "undefined") {
    return { ...DEFAULT_CONSENT_PREFERENCES };
  }
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return parseStoredConsent(raw);
  } catch {
    return { ...DEFAULT_CONSENT_PREFERENCES };
  }
}

export function hasConsent(
  category: ConsentCategory,
  prefs: ConsentPreferences = getConsentPreferences(),
): boolean {
  if (category === "essential") return true;
  if (!prefs.decided) return false;
  if (category === "analytics") return prefs.analytics === true;
  if (category === "marketing") return prefs.marketing === true;
  return false;
}

export function saveConsentPreferences(input: {
  analytics: boolean;
  marketing: boolean;
}): ConsentPreferences {
  const next: ConsentPreferences = {
    essential: true,
    analytics: Boolean(input.analytics),
    marketing: Boolean(input.marketing),
    updatedAt: new Date().toISOString(),
    policyVersion: CONSENT_POLICY_VERSION,
    decided: true,
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota / private mode failures
    }
    try {
      const compact = encodeURIComponent(
        `v=${next.policyVersion}&a=${next.analytics ? 1 : 0}&m=${next.marketing ? 1 : 0}`,
      );
      document.cookie = `${CONSENT_COOKIE_NAME}=${compact}; Path=/; Max-Age=31536000; SameSite=Lax`;
    } catch {
      // ignore cookie write error
    }
  }

  notifyListeners(next);
  return next;
}

export function acceptAllConsent(): ConsentPreferences {
  return saveConsentPreferences({ analytics: true, marketing: true });
}

export function revokeOptionalConsent(): ConsentPreferences {
  return saveConsentPreferences({ analytics: false, marketing: false });
}

export function subscribeConsentChange(listener: ConsentListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Strict opt-in gate for non-essential analytics / marketing pixels.
 * Prevents loading or running any callback before explicit opt-in consent.
 * Automatically executes once if the user opts in later during the same session.
 */
export function runWhenConsented(
  category: Exclude<ConsentCategory, "essential">,
  loader: () => void,
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  let executed = false;
  const tryExecute = (prefs: ConsentPreferences) => {
    if (executed) return;
    if (hasConsent(category, prefs)) {
      executed = true;
      loader();
    }
  };

  tryExecute(getConsentPreferences());
  if (executed) return () => {};

  const unsubscribe = subscribeConsentChange((next) => {
    tryExecute(next);
    if (executed) unsubscribe();
  });

  return unsubscribe;
}
