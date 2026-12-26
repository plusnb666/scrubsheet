import { CF_ANALYTICS_TOKEN, GOATCOUNTER_CODE, SELF_ANALYTICS_URL } from '../config/commerce';

declare global {
  interface Window {
    goatcounter?: {
      count?: (vars: { path: string; title?: string; event?: boolean }) => void;
    };
  }
}

let initialized = false;

function sendSelfHit(payload: { path: string; referrer?: string; event?: string }): void {
  if (!SELF_ANALYTICS_URL || typeof fetch === 'undefined') return;
  try {
    fetch(`${SELF_ANALYTICS_URL}/hit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never interrupt user flow on analytics failure
  }
}

/**
 * Loads lightweight, cookie-free aggregate analytics on page boot if configured.
 * Strictly NEVER called during file parsing, pasting, or scrubbing so DevTools
 * Network tab stays at 0 requests while handling user data.
 */
export function initAnalytics(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;

  if (SELF_ANALYTICS_URL) {
    sendSelfHit({
      path: typeof location !== 'undefined' ? location.pathname : '/',
      referrer: document.referrer || '',
    });
  }

  if (GOATCOUNTER_CODE && !document.querySelector('script[data-goatcounter]')) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://gc.zgo.at/count.js';
    script.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    document.head.appendChild(script);
  }

  if (CF_ANALYTICS_TOKEN && !document.querySelector('script[data-cf-beacon]')) {
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.dataset.cfBeacon = JSON.stringify({ token: CF_ANALYTICS_TOKEN });
    document.head.appendChild(script);
  }
}

/**
 * Records an anonymous UI funnel event (e.g. promo copy, modal open, checkout click).
 * No-op if analytics is not configured or blocked by an ad-blocker.
 */
export function trackEvent(eventName: string, title?: string): void {
  if (typeof window === 'undefined') return;
  if (SELF_ANALYTICS_URL) {
    sendSelfHit({
      path: typeof location !== 'undefined' ? location.pathname : '/',
      event: eventName,
    });
  }
  try {
    window.goatcounter?.count?.({
      path: eventName,
      title: title ?? eventName,
      event: true,
    });
  } catch {
    // Never interrupt user flow on analytics failure
  }
}
