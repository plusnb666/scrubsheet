import { ChevronDown, FileSpreadsheet, ShieldAlert, Terminal, Users } from 'lucide-react';
import { useState } from 'react';
import type { Locale, Translations } from '../i18n/translations';

interface UseCasesSeoProps {
  locale: Locale;
  t: Translations;
}

const USE_CASES = [
  {
    icon: FileSpreadsheet,
    href: './guides/anonymize-csv-for-chatgpt.html',
    titleEn: 'Anonymize CSV for ChatGPT',
    titleZh: '安全上传 CSV 给 ChatGPT 分析',
    descEn:
      'Replace customer emails, phones, and cards with consistent tokens like <<EMAIL_001>> so LLMs keep cohort & repeat-buyer math accurate without ever seeing real PII.',
    descZh:
      '用一致的令牌 <<EMAIL_001>> 替换真实邮箱、手机号与卡号，让 AI 在不接触隐私的前提下准确完成留存、复购与分组分析。',
  },
  {
    icon: Terminal,
    href: './guides/remove-api-keys-from-logs.html',
    titleEn: 'Remove API Keys from Debug Logs',
    titleZh: '一键清理日志中的 API 密钥',
    descEn:
      'Catch OpenAI, GitHub, AWS, Stripe, Slack tokens, JWTs, and Bearer headers before sharing stack traces in Slack, GitHub Issues, or AI coding assistants.',
    descZh:
      '在分享报错日志给同事、提 Issue 或喂给 AI 助手前，自动识别并掩码 OpenAI、GitHub、AWS、Stripe、JWT 与 Bearer 令牌。',
  },
  {
    icon: Users,
    href: './guides/china-id-phone-local-scrubber.html',
    titleEn: 'GDPR-Safe Client-Side Exports',
    titleZh: '符合 GDPR 的本地表格脱敏',
    descEn:
      'Zero data leaves your device. Process HR spreadsheets, payroll exports, and China 18-digit Resident IDs with checksum validation right in memory.',
    descZh:
      '零数据外传。支持在浏览器内存中处理人事薪资表与 18 位身份证号，内置国标校验位算法降低误报率。',
  },
];

export function UseCasesSeo({ locale, t }: UseCasesSeoProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="space-y-16 bg-slate-50 py-16">
      {/* Use Cases */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-slate-900">
          {t.useCasesTitle}
        </h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {USE_CASES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.titleEn}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                  {locale === 'en' ? item.titleEn : item.titleZh}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {locale === 'en' ? item.descEn : item.descZh}
                </p>
                <a
                  href={item.href}
                  className="mt-3 inline-block text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  {locale === 'en' ? 'Read guide →' : '查看指南 →'}
                </a>
              </article>
            );
          })}
        </div>
      </section>

      {/* Verify Privacy */}
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {t.verifyPrivacyTitle}
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-slate-700">
                {t.verifyPrivacySteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-semibold tracking-tight text-slate-900">
          {t.faqTitle}
        </h2>
        <div className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {t.faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-slate-900 hover:bg-slate-50/70"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs leading-relaxed text-slate-600">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
