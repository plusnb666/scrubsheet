import {
  CREEM_PRODUCT_ID,
  GUMROAD_PRODUCT_ID,
  LICENSE_PROXY_URL,
  PAYMENT_PROVIDER,
  type PaymentProvider,
} from '../config/commerce';

const STORAGE_KEY = 'scrubsheet_license_v1';

export interface StoredLicense {
  key: string;
  provider: PaymentProvider | 'dev-preview';
  activatedAt: string;
  customerEmail?: string;
}

export interface ActivationResult {
  success: boolean;
  license?: StoredLicense;
  error?: string;
}

export function loadStoredLicense(): StoredLicense | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicense>;
    if (!parsed || typeof parsed.key !== 'string' || !parsed.key.trim()) return null;
    return {
      key: parsed.key,
      provider: parsed.provider ?? 'unconfigured',
      activatedAt: parsed.activatedAt ?? new Date().toISOString(),
      customerEmail: parsed.customerEmail,
    };
  } catch {
    return null;
  }
}

export function saveStoredLicense(license: StoredLicense): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(license));
}

export function clearStoredLicense(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Validates a license key directly against the configured Merchant of Record API
 * (Lemon Squeezy or Gumroad). Zero backend required.
 */
export async function activateLicenseKey(rawKey: string): Promise<ActivationResult> {
  const key = rawKey.trim();
  if (!key) {
    return { success: false, error: 'Please enter a license key.' };
  }

  // Dev-only local preview unlock (never active in production builds)
  if (import.meta.env.DEV && key.toUpperCase() === 'DEV-PREVIEW') {
    const devLicense: StoredLicense = {
      key: 'DEV-PREVIEW',
      provider: 'dev-preview',
      activatedAt: new Date().toISOString(),
    };
    saveStoredLicense(devLicense);
    return { success: true, license: devLicense };
  }

  if (PAYMENT_PROVIDER === 'creem') {
    const endpoint = LICENSE_PROXY_URL
      ? `${LICENSE_PROXY_URL}/activate`
      : 'https://api.creem.io/v1/client/licenses/activate';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key,
          instance_name: 'scrubsheet-web',
        }),
      });
      const data = (await response.json()) as {
        valid?: boolean;
        status?: string;
        product_id?: string;
        instance?: { id?: string };
        message?: string;
        error?: string;
      };
      const matchesProduct =
        !CREEM_PRODUCT_ID || !data.product_id || data.product_id === CREEM_PRODUCT_ID;
      if (response.ok && (data.valid === true || data.status === 'active') && matchesProduct) {
        const license: StoredLicense = {
          key,
          provider: 'creem',
          activatedAt: new Date().toISOString(),
        };
        saveStoredLicense(license);
        return { success: true, license };
      }
      return {
        success: false,
        error: data.error || data.message || 'License key is invalid or inactive.',
      };
    } catch {
      return {
        success: false,
        error: 'Unable to reach Creem license server. Check your connection.',
      };
    }
  }

  if (PAYMENT_PROVIDER === 'lemonsqueezy') {
    try {
      const response = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          license_key: key,
          instance_name: 'scrubsheet-web',
        }),
      });
      const data = (await response.json()) as {
        valid?: boolean;
        error?: string;
        meta?: { customer_email?: string };
      };
      if (data.valid) {
        const license: StoredLicense = {
          key,
          provider: 'lemonsqueezy',
          activatedAt: new Date().toISOString(),
          customerEmail: data.meta?.customer_email,
        };
        saveStoredLicense(license);
        return { success: true, license };
      }
      return {
        success: false,
        error: data.error || 'License key is invalid or inactive.',
      };
    } catch {
      return {
        success: false,
        error: 'Unable to reach Lemon Squeezy license server. Check your connection.',
      };
    }
  }

  if (PAYMENT_PROVIDER === 'gumroad') {
    if (!GUMROAD_PRODUCT_ID) {
      return {
        success: false,
        error: 'Gumroad product ID is not configured yet.',
      };
    }
    try {
      const response = await fetch('https://api.gumroad.com/v2/licenses/verify', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          product_id: GUMROAD_PRODUCT_ID,
          license_key: key,
        }),
      });
      const data = (await response.json()) as {
        success?: boolean;
        message?: string;
        purchase?: { email?: string; refunded?: boolean; chargebacked?: boolean };
      };
      if (data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
        const license: StoredLicense = {
          key,
          provider: 'gumroad',
          activatedAt: new Date().toISOString(),
          customerEmail: data.purchase?.email,
        };
        saveStoredLicense(license);
        return { success: true, license };
      }
      return {
        success: false,
        error: data.message || 'License key is invalid or refunded.',
      };
    } catch {
      return {
        success: false,
        error: 'Unable to reach Gumroad license server. Check your connection.',
      };
    }
  }

  return {
    success: false,
    error:
      'Payment provider is not connected yet. Set VITE_PAYMENT_PROVIDER and checkout URL in deployment settings.',
  };
}
