import { ShieldCheck } from 'lucide-react';
import { SUPPORT_EMAIL } from '../config/commerce';
import type { Translations } from '../i18n/translations';

interface FooterProps {
  t: Translations;
}

export function Footer({ t }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>{t.footerPrivacy}</span>
        </div>
        <div className="flex items-center gap-4">
          {SUPPORT_EMAIL && (
            <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-slate-800">
              {SUPPORT_EMAIL}
            </a>
          )}
          <span className="font-mono">{t.footerBuiltWith}</span>
        </div>
      </div>
    </footer>
  );
}
