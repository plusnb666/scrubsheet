import { useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, Loader2, X } from 'lucide-react';
import { CHECKOUT_URL, isCheckoutConfigured, LAUNCH_PROMO, PRICING } from '../config/commerce';
import { trackEvent } from '../engine/analytics';
import {
  activateLicenseKey,
  clearStoredLicense,
  type StoredLicense,
} from '../engine/license';
import type { Locale, Translations } from '../i18n/translations';

interface LicenseModalProps {
  locale: Locale;
  t: Translations;
  open: boolean;
  license: StoredLicense | null;
  onClose: () => void;
  onLicenseChange: (license: StoredLicense | null) => void;
}

export function LicenseModal({
  locale,
  t,
  open,
  license,
  onClose,
  onLicenseChange,
}: LicenseModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async () => {
    trackEvent('promo-copy', 'Copied FIRST10 code');
    try {
      await navigator.clipboard.writeText(LAUNCH_PROMO.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failure cleanly
    }
  };

  if (!open) return null;

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await activateLicenseKey(keyInput);
    setLoading(false);
    if (res.success && res.license) {
      onLicenseChange(res.license);
      setKeyInput('');
      onClose();
    } else {
      setError(res.error ?? 'Activation failed.');
    }
  };

  const handleDeactivate = () => {
    clearStoredLicense();
    onLicenseChange(null);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
              <KeyRound className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-slate-900">{t.modalTitle}</h3>
              <p className="text-xs text-slate-500">{t.modalDesc}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {license ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
              <div className="font-semibold">{t.proActive}</div>
              <div className="mt-1 font-mono text-[11px]">
                {license.key.slice(0, 4)}••••{license.key.slice(-4)} ({license.provider})
              </div>
              {license.customerEmail && (
                <div className="mt-1 text-emerald-700">{license.customerEmail}</div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleDeactivate}
                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                {t.modalDeactivate}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                {t.modalCancel}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {isCheckoutConfigured && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {locale === 'zh' ? 'ScrubSheet Pro 终身买断' : 'ScrubSheet Pro Lifetime'}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-sm font-semibold text-emerald-800">
                      ${LAUNCH_PROMO.promoUsd}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 line-through">
                      ${PRICING.proLifetimeUsd}
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px] text-emerald-900">
                  <span>
                    {locale === 'zh'
                      ? `前 ${LAUNCH_PROMO.maxRedemptions} 名立减 $20 折扣码：`
                      : `First ${LAUNCH_PROMO.maxRedemptions} buyers code:`}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-semibold text-emerald-800 hover:bg-emerald-200"
                  >
                    {copiedCode ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCode ? t.copied : LAUNCH_PROMO.code}</span>
                  </button>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                  {locale === 'zh'
                    ? '不限行数、完整可逆还原、导出映射字典与自定义正则。付款后即刻发送激活码。'
                    : 'Unlimited local rows, full token restore, Vault Map exports & custom regex. Instant key delivery.'}
                </p>
                <a
                  href={CHECKOUT_URL}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackEvent('checkout-click', 'Clicked Creem Checkout (Modal)')}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <span>
                    {locale === 'zh'
                      ? `立即购买（用码 ${LAUNCH_PROMO.code} 仅 $${LAUNCH_PROMO.promoUsd}）`
                      : `Buy Pro — $${LAUNCH_PROMO.promoUsd} with ${LAUNCH_PROMO.code}`}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            <div className="flex items-center gap-2 text-[10px] font-medium tracking-wide text-slate-400 uppercase">
              <span className="h-px flex-1 bg-slate-200" />
              <span>{locale === 'zh' ? '已有激活码？' : 'Already have a key?'}</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleActivate} className="space-y-4">
              <div>
                <input
                  type="text"
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    setError(null);
                  }}
                  placeholder={t.modalPlaceholder}
                  autoFocus={!isCheckoutConfigured}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
                {import.meta.env.DEV && (
                  <p className="mt-1.5 text-[11px] text-slate-500">{t.modalDevHint}</p>
                )}
                {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t.modalCancel}
                </button>
                <button
                  type="submit"
                  disabled={loading || !keyInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t.modalActivate}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
