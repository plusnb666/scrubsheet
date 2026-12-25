import { useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import {
  BUILTIN_RULES,
  COMPLIANCE_PRESETS,
  validateCustomRegex,
  type CompliancePreset,
  type CustomRule,
  type PiiCategory,
} from '../engine/piiRules';
import type { ScrubMode } from '../engine/scrubber';
import type { HygieneOptions } from '../engine/csvEngine';
import type { Locale, Translations } from '../i18n/translations';

interface RuleSidebarProps {
  locale: Locale;
  t: Translations;
  mode: ScrubMode;
  onModeChange: (mode: ScrubMode) => void;
  enabledCategories: Record<PiiCategory, boolean>;
  onToggleCategory: (id: PiiCategory) => void;
  onApplyPreset: (preset: CompliancePreset) => void;
  piiCounts: Record<string, number>;
  hygiene: HygieneOptions;
  onHygieneChange: (next: HygieneOptions) => void;
  customRules: CustomRule[];
  onAddCustomRule: (name: string, pattern: string) => void;
  onToggleCustomRule: (id: string) => void;
  onDeleteCustomRule: (id: string) => void;
  isPro: boolean;
  onOpenUpgrade: () => void;
}

export function RuleSidebar({
  locale,
  t,
  mode,
  onModeChange,
  enabledCategories,
  onToggleCategory,
  onApplyPreset,
  piiCounts,
  hygiene,
  onHygieneChange,
  customRules,
  onAddCustomRule,
  onToggleCustomRule,
  onDeleteCustomRule,
  isPro,
  onOpenUpgrade,
}: RuleSidebarProps) {
  const [ruleName, setRuleName] = useState('');
  const [rulePattern, setRulePattern] = useState('');
  const [regexError, setRegexError] = useState<string | null>(null);

  const handleAddRule = () => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    const validation = validateCustomRegex(rulePattern);
    if (!validation.valid) {
      setRegexError(validation.error ?? 'Invalid regex');
      return;
    }
    const name = ruleName.trim() || 'CUSTOM';
    onAddCustomRule(name, rulePattern.trim());
    setRuleName('');
    setRulePattern('');
    setRegexError(null);
  };

  return (
    <aside className="space-y-5">
      {/* Presets */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {t.presetsTitle}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {COMPLIANCE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white"
            >
              {locale === 'en' ? preset.labelEn : preset.labelZh}
            </button>
          ))}
        </div>
      </section>

      {/* Scrub Mode */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {t.modeTitle}
        </h3>
        <div className="space-y-2">
          {(
            [
              { id: 'token', title: t.modeToken, desc: t.modeTokenDesc },
              { id: 'mask', title: t.modeMask, desc: t.modeMaskDesc },
              { id: 'redact', title: t.modeRedact, desc: t.modeRedactDesc },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onModeChange(item.id)}
                className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                  <span
                    className={`h-3.5 w-3.5 rounded-full border ${
                      active
                        ? 'border-emerald-600 bg-emerald-600 ring-2 ring-emerald-200'
                        : 'border-slate-300'
                    }`}
                  />
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Built-in Rules */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {t.rulesTitle}
        </h3>
        <div className="space-y-2">
          {BUILTIN_RULES.map((rule) => {
            const enabled = enabledCategories[rule.id];
            const count = piiCounts[rule.id] ?? 0;
            return (
              <label
                key={rule.id}
                className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-50"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={() => onToggleCategory(rule.id)}
                    className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                  />
                  <div>
                    <div className="text-xs font-medium text-slate-800">
                      {locale === 'en' ? rule.labelEn : rule.labelZh}
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                    count > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      {/* Hygiene */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {t.hygieneTitle}
        </h3>
        <div className="space-y-2">
          {(
            [
              { key: 'trimWhitespace', label: t.trimWhitespace },
              { key: 'dropEmptyRows', label: t.dropEmptyRows },
              { key: 'deduplicateRows', label: t.deduplicateRows },
              { key: 'normalizeEmails', label: t.normalizeEmails },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={hygiene[item.key]}
                onChange={(e) =>
                  onHygieneChange({ ...hygiene, [item.key]: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-slate-900"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Custom Regex Rules */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            {t.customRulesTitle}
          </h3>
          {!isPro && (
            <span className="inline-flex items-center gap-1 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
              <Lock className="h-2.5 w-2.5" />
              {t.proBadge}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <input
            type="text"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            placeholder={t.customRuleName}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={rulePattern}
              onChange={(e) => {
                setRulePattern(e.target.value);
                setRegexError(null);
              }}
              placeholder={t.customRulePattern}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddRule}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.addRule}</span>
            </button>
          </div>
          {regexError && <p className="text-[11px] text-red-600">{regexError}</p>}

          {customRules.length > 0 && (
            <ul className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
              {customRules.map((rule) => (
                <li
                  key={rule.id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2 py-1.5 text-xs"
                >
                  <label className="flex min-w-0 cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={() => onToggleCustomRule(rule.id)}
                      className="h-3.5 w-3.5 accent-slate-900"
                    />
                    <span className="truncate font-mono text-[11px] text-slate-700">
                      {rule.name}: /{rule.pattern}/
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomRule(rule.id)}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="Delete rule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </aside>
  );
}
