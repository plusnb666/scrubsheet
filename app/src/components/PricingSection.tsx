import { useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, Mail } from 'lucide-react';
import {
  CHECKOUT_URL,
  CN_CHECKOUT_URL,
  isCheckoutConfigured,
  isCnCheckoutConfigured,
  LAUNCH_PROMO,
  PRICING,
  SUPPORT_EMAIL,
} from '../config/commerce';
import { trackEvent } from '../engine/analytics';
import type { Locale, Translations } from '../i18n/translations';

interface PricingSectionProps {
  locale: Locale;
  t: Translations;
  isPro: boolean;
  onOpenLicenseModal: () => void;
}

export function PricingSection({
  locale,
  t,
  isPro,
  onOpenLicenseModal,
}: PricingSectionProps) {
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

  return (
    <section id="pricing" className="border-t border-slate-200 bg-white py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {t.pricingTitle}
          </h2>
          <p className="mt-3 text-sm text-slate-600">{t.pricingSubtitle}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {/* Free Tier */}
          <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50/50 p-7">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">{t.freePlanTitle}</h3>
              <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                {t.freePlanPeriod}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900">
                {t.freePlanPrice}
              </span>
            </div>
            <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-700">
              {t.freeFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <a
              href="#workbench"
              className="mt-8 block w-full rounded-xl border border-slate-300 bg-white py-2.5 text-center text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
            >
              {t.tabScrub}
            </a>
          </div>

          {/* Pro Lifetime */}
          <div className="flex flex-col rounded-2xl border-2 border-slate-900 bg-white p-7 shadow-sm">
            <div className="flex items-baseline justify-between">
              <h3 className="text-base font-semibold text-slate-900">{t.proPlanTitle}</h3>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                {t.proPlanPeriod}
              </span>
            </div>
            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900">
                {locale === 'zh' ? `¥${PRICING.proLifetimeCny}` : `$${PRICING.proLifetimeUsd}`}
              </span>
              <span className="font-mono text-sm text-slate-400 line-through">
                {locale === 'zh' ? '$49' : `$${PRICING.proRegularUsd}`}
              </span>
              {locale === 'en' && (
                <span className="text-xs text-slate-500">≈ ¥{PRICING.proLifetimeCny}</span>
              )}
            </div>

            <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-700">
              {t.proFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 space-y-2.5">
              {!isPro && isCheckoutConfigured && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <span>
                    {locale === 'zh'
                      ? `首发早鸟（限前 ${LAUNCH_PROMO.maxRedemptions} 名）：用码仅 $${LAUNCH_PROMO.promoUsd}`
                      : `First ${LAUNCH_PROMO.maxRedemptions} buyers: $${LAUNCH_PROMO.promoUsd} with code`}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
                  >
                    {copiedCode ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedCode ? t.copied : LAUNCH_PROMO.code}</span>
                  </button>
                </div>
              )}

              {isPro ? (
                <div className="w-full rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-center text-sm font-semibold text-emerald-800">
                  {t.proActive}
                </div>
              ) : isCheckoutConfigured ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <a
                    href={CHECKOUT_URL}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackEvent('checkout-click', 'Clicked Creem Checkout (Pricing)')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <span>
                      {locale === 'zh'
                        ? `立即购买（用码 ${LAUNCH_PROMO.code} 仅 $${LAUNCH_PROMO.promoUsd}）`
                        : `${t.buyProGlobal} — $${LAUNCH_PROMO.promoUsd} w/ ${LAUNCH_PROMO.code}`}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  {isCnCheckoutConfigured && (
                    <a
                      href={CN_CHECKOUT_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50"
                    >
                      <span>{t.buyProCn}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <a
                    href={`mailto:${SUPPORT_EMAIL || 'plusnb88@gmail.com'}?subject=ScrubSheet%20Pro%20Lifetime%20License`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    <Mail className="h-4 w-4" />
                    <span>{t.checkoutUnconfiguredTitle}</span>
                  </a>
                  <p className="text-center text-[11px] leading-relaxed text-slate-500">
                    {t.checkoutUnconfiguredDesc}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={onOpenLicenseModal}
                className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>{t.alreadyPurchased}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
