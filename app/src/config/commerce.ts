export type PaymentProvider = 'creem' | 'lemonsqueezy' | 'gumroad' | 'unconfigured';

export const FREE_ROW_LIMIT = 50;
export const FREE_RESTORE_TOKEN_LIMIT = 3;

export const PRICING = {
  proLifetimeUsd: 29,
  proRegularUsd: 49,
  proLifetimeCny: 99,
} as const;

export const LAUNCH_PROMO = {
  code: 'FIRST10',
  promoUsd: 9,
  regularUsd: 29,
  maxRedemptions: 10,
} as const;

const rawProvider = (import.meta.env.VITE_PAYMENT_PROVIDER ?? '').trim().toLowerCase();
export const PAYMENT_PROVIDER: PaymentProvider =
  rawProvider === 'creem' || rawProvider === 'lemonsqueezy' || rawProvider === 'gumroad'
    ? rawProvider
    : 'unconfigured';

export const CHECKOUT_URL = (import.meta.env.VITE_CHECKOUT_URL ?? '').trim();
export const CN_CHECKOUT_URL = (import.meta.env.VITE_CN_CHECKOUT_URL ?? '').trim();
export const CREEM_PRODUCT_ID = (import.meta.env.VITE_CREEM_PRODUCT_ID ?? '').trim();
export const LEMON_STORE_ID = (import.meta.env.VITE_LEMON_STORE_ID ?? '').trim();
export const GUMROAD_PRODUCT_ID = (import.meta.env.VITE_GUMROAD_PRODUCT_ID ?? '').trim();
export const LICENSE_PROXY_URL = (import.meta.env.VITE_LICENSE_PROXY_URL ?? '').trim().replace(/\/+$/, '');
export const ANALYTICS_DOMAIN = (import.meta.env.VITE_ANALYTICS_DOMAIN ?? '').trim();
export const GOATCOUNTER_CODE = (import.meta.env.VITE_GOATCOUNTER_CODE ?? '').trim();
export const CF_ANALYTICS_TOKEN = (import.meta.env.VITE_CF_ANALYTICS_TOKEN ?? '').trim();
export const SELF_ANALYTICS_URL = (import.meta.env.VITE_SELF_ANALYTICS_URL ?? '').trim().replace(/\/+$/, '');
export const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL ?? '').trim();

export const isCheckoutConfigured = Boolean(
  CHECKOUT_URL && (CHECKOUT_URL.startsWith('https://') || CHECKOUT_URL.startsWith('http://'))
);

export const isCnCheckoutConfigured = Boolean(
  CN_CHECKOUT_URL && (CN_CHECKOUT_URL.startsWith('https://') || CN_CHECKOUT_URL.startsWith('http://'))
);

export const isLicenseApiConfigured =
  PAYMENT_PROVIDER === 'creem' ||
  PAYMENT_PROVIDER === 'lemonsqueezy' ||
  (PAYMENT_PROVIDER === 'gumroad' && Boolean(GUMROAD_PRODUCT_ID));
