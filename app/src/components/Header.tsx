import { Globe, KeyRound, ShieldCheck } from 'lucide-react';
import { isCheckoutConfigured } from '../config/commerce';
import type { Locale, Translations } from '../i18n/translations';

interface HeaderProps {
  locale: Locale;
  t: Translations;
  isPro: boolean;
  onToggleLocale: () => void;
  onOpenLicenseModal: () => void;
}

export function Header({
  locale,
  t,
  isPro,
  onToggleLocale,
  onOpenLicenseModal,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-emerald-400">
            <ShieldCheck className="h-4.5 w-4.5" />
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight text-slate-900">
              {t.brand}
            </span>
            <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-slate-600 sm:inline-block">
              {t.taglineBadge}
            </span>
          </div>
        </a>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 md:flex"
            title="Zero network uploads"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="font-mono">{t.zeroUploadBadge}</span>
          </div>

          <button
            type="button"
            onClick={onToggleLocale}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            aria-label="Switch language"
          >
            <Globe className="h-3.5 w-3.5 text-slate-500" />
            <span>{locale === 'en' ? '中文' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLicenseModal}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              isPro
                ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>
              {isPro
                ? t.proActive
                : isCheckoutConfigured
                  ? locale === 'en'
                    ? 'Get Pro'
                    : '升级 Pro'
                  : t.activateLicense}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
