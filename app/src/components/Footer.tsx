import { ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { SUPPORT_EMAIL } from '../config/commerce';
import type { Locale, Translations } from '../i18n/translations';

interface FooterProps {
  locale: Locale;
  t: Translations;
}

type PolicyId = 'privacy' | 'terms' | 'refund';

const POLICY_COPY: Record<
  Locale,
  Record<PolicyId, { label: string; title: string; paragraphs: string[] }>
> = {
  en: {
    privacy: {
      label: 'Privacy Policy',
      title: 'Privacy Policy',
      paragraphs: [
        'ScrubSheet processes all uploaded and pasted CSV, TSV, JSON, TXT, and log files 100% locally inside your browser memory.',
        'We do not operate a backend server that stores, logs, inspects, or transmits your files or detected personal data (PII). You can verify zero network uploads at any time using your browser DevTools Network tab.',
        'When you activate a ScrubSheet Pro license key, only your license key and a generic instance identifier are sent over HTTPS to validate your license through our Merchant of Record (Creem / payment processor). Activated state is stored locally in your browser via localStorage.',
        'To measure site traffic and improve the product, we may collect anonymous, cookie-free aggregate pageview counts on initial page load. No personal data, file names, or file contents are ever included.',
        'Effective date: December 25, 2026.',
      ],
    },
    terms: {
      label: 'Terms of Service',
      title: 'Terms of Service',
      paragraphs: [
        'ScrubSheet is provided as a browser-based utility for personal and commercial data hygiene and anonymization workflows.',
        'Purchasing a ScrubSheet Pro Lifetime license grants a non-exclusive, non-transferable license to unlock Pro features (unlimited local rows, Vault Map export, and custom regex rules) on your devices.',
        'You retain 100% ownership and responsibility for all data you process. While ScrubSheet uses industry-standard regex and checksum validation (Luhn and ISO 7064 MOD 11-2), automated detection cannot guarantee 100% recall on every edge case. Please review scrubbed output before sharing externally.',
        'The software is provided "as is" without warranties of any kind.',
      ],
    },
    refund: {
      label: 'Refund Policy',
      title: '14-Day Refund Policy',
      paragraphs: [
        'If ScrubSheet Pro does not fit your workflow, you may request a full refund within 14 days of purchase — no questions asked.',
        'Refunds are processed directly through our Merchant of Record (the payment platform listed on your receipt) or by contacting our support email with your order reference.',
        'Once a refund is issued, the associated Pro license key will be deactivated.',
      ],
    },
  },
  zh: {
    privacy: {
      label: '隐私政策',
      title: '隐私政策 (Privacy Policy)',
      paragraphs: [
        'ScrubSheet 在你的浏览器内存中 100% 本地处理所有上传或粘贴的 CSV、TSV、JSON、TXT 与日志文件。',
        '我们不运营任何用于存储、记录、读取或传输你文件及敏感信息（PII）的后端服务器。你可以随时打开浏览器 F12 → Network 面板验证零数据上传。',
        '仅在你手动激活 ScrubSheet Pro 许可证时，系统会通过 HTTPS 将激活码提交给合规代收平台（Creem 等 Merchant of Record）完成校验，并将激活状态保存在你的本地浏览器缓存中。',
        '为统计网站访问量并改进产品体验，页面加载时可能会记录匿名、无 Cookie 的汇总访问计数，绝不包含任何个人身份信息、文件名或文件内容。',
        '生效日期：2026 年 12 月 25 日。',
      ],
    },
    terms: {
      label: '服务条款',
      title: '服务条款 (Terms of Service)',
      paragraphs: [
        'ScrubSheet 是一款运行在浏览器本地的数据清洗与隐私脱敏工具，可用于个人及商业工作流。',
        '购买 ScrubSheet Pro 终身版后，你将获得非独占、不可转让的 Pro 功能使用许可（不限行数、导出映射字典及自定义正则规则）。',
        '你对所处理的全部数据保留 100% 所有权与合规责任。尽管本工具内置了行业常用规则与校验位算法（Luhn 与国标 MOD 11-2），自动化检测仍无法保证涵盖所有边缘场景，请在对外分享前自行复核脱敏结果。',
        '本软件按“现状”提供。',
      ],
    },
    refund: {
      label: '退款政策',
      title: '14 天无理由退款政策',
      paragraphs: [
        '如果 ScrubSheet Pro 不符合你的工作流需求，你可以在购买后 14 天内申请全额退款，无需繁琐理由。',
        '退款可通过你订单邮件中的收款平台（Merchant of Record）直接发起，或携带订单号联系支持邮箱办理。',
        '退款完成后，对应的 Pro 激活码将会自动停用。',
      ],
    },
  },
};

export function Footer({ locale, t }: FooterProps) {
  const [activePolicy, setActivePolicy] = useState<PolicyId | null>(null);
  const policies = POLICY_COPY[locale];

  return (
    <>
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>{t.footerPrivacy}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            {(['privacy', 'terms', 'refund'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePolicy(id)}
                className="transition hover:text-slate-900"
              >
                {policies[id].label}
              </button>
            ))}
            {SUPPORT_EMAIL && (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="transition hover:text-slate-900">
                {SUPPORT_EMAIL}
              </a>
            )}
            <span className="font-mono">{t.footerBuiltWith}</span>
          </div>
        </div>
      </footer>

      {activePolicy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
          onClick={() => setActivePolicy(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                {policies[activePolicy].title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePolicy(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-600">
              {policies[activePolicy].paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {SUPPORT_EMAIL && (
                <p className="pt-1 font-medium text-slate-800">
                  Contact: <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">{SUPPORT_EMAIL}</a>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
