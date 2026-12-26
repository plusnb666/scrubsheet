import { useMemo, useRef, useState } from 'react';
import { Check, Copy, FileUp, RotateCcw, ShieldCheck, Sparkles, Trash2 } from 'lucide-react';
import { isCheckoutConfigured, LAUNCH_PROMO } from './config/commerce';
import { trackEvent } from './engine/analytics';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LicenseModal } from './components/LicenseModal';
import { PreviewDiffTable } from './components/PreviewDiffTable';
import { PricingSection } from './components/PricingSection';
import { RestorePanel } from './components/RestorePanel';
import { RuleSidebar } from './components/RuleSidebar';
import { UseCasesSeo } from './components/UseCasesSeo';
import { processDataset, type HygieneOptions } from './engine/csvEngine';
import { loadStoredLicense, type StoredLicense } from './engine/license';
import {
  BUILTIN_RULES,
  type CompliancePreset,
  type CustomRule,
  type PiiCategory,
} from './engine/piiRules';
import { SAMPLE_DATASETS } from './engine/samples';
import { type ScrubMode, type VaultMap } from './engine/scrubber';
import { TRANSLATIONS, type Locale } from './i18n/translations';

function createDefaultCategories(): Record<PiiCategory, boolean> {
  return BUILTIN_RULES.reduce(
    (acc, rule) => {
      acc[rule.id] = rule.defaultEnabled;
      return acc;
    },
    {} as Record<PiiCategory, boolean>
  );
}

function detectInitialLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) {
    return 'zh';
  }
  return 'en';
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(detectInitialLocale);
  const t = TRANSLATIONS[locale];

  const [activeTab, setActiveTab] = useState<'scrub' | 'restore'>('scrub');
  const [rawInput, setRawInput] = useState<string>(SAMPLE_DATASETS[0].content);
  const [filename, setFilename] = useState<string>(SAMPLE_DATASETS[0].filename);
  const [dragging, setDragging] = useState(false);

  const [mode, setMode] = useState<ScrubMode>('token');
  const [enabledCategories, setEnabledCategories] = useState<Record<PiiCategory, boolean>>(
    createDefaultCategories
  );
  const [customRules, setCustomRules] = useState<CustomRule[]>([]);
  const [hygiene, setHygiene] = useState<HygieneOptions>({
    trimWhitespace: true,
    dropEmptyRows: true,
    deduplicateRows: true,
    normalizeEmails: true,
    excludedColumns: [],
  });

  const [license, setLicense] = useState<StoredLicense | null>(() => loadStoredLicense());
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [importedVault, setImportedVault] = useState<VaultMap | null>(null);
  const [bannerCopied, setBannerCopied] = useState(false);

  const handleCopyPromo = async () => {
    trackEvent('promo-copy', 'Copied FIRST10 code');
    try {
      await navigator.clipboard.writeText(LAUNCH_PROMO.code);
      setBannerCopied(true);
      setTimeout(() => setBannerCopied(false), 1800);
    } catch {
      // Ignore clipboard failure cleanly
    }
  };

  const openUpgradeModal = () => {
    trackEvent('upgrade-modal-open', 'Opened Pro Modal');
    setLicenseModalOpen(true);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isPro = Boolean(license);

  const processed = useMemo(
    () =>
      processDataset(
        rawInput,
        {
          mode,
          enabledCategories,
          customRules,
          hygiene,
          isPro,
        },
        filename
      ),
    [rawInput, mode, enabledCategories, customRules, hygiene, isPro, filename]
  );

  const activeVault = importedVault ?? processed.vault;

  const handleLoadFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setFilename(file.name);
      setRawInput(content);
      setImportedVault(null);
      setHygiene((prev) => ({ ...prev, excludedColumns: [] }));
    };
    reader.readAsText(file);
  };

  const handleApplyPreset = (preset: CompliancePreset) => {
    setMode(preset.mode);
    const next = createDefaultCategories();
    for (const key of Object.keys(next) as PiiCategory[]) {
      next[key] = preset.enabledCategories.includes(key);
    }
    setEnabledCategories(next);
  };

  const handleToggleCategory = (id: PiiCategory) => {
    setEnabledCategories((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddCustomRule = (name: string, pattern: string) => {
    setCustomRules((prev) => [
      ...prev,
      { id: `${Date.now()}`, name, pattern, enabled: true },
    ]);
  };

  const handleToggleCustomRule = (id: string) => {
    setCustomRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleDeleteCustomRule = (id: string) => {
    setCustomRules((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div id="top" className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        locale={locale}
        t={t}
        isPro={isPro}
        onToggleLocale={() => setLocale((prev) => (prev === 'en' ? 'zh' : 'en'))}
        onOpenLicenseModal={openUpgradeModal}
      />

      {!isPro && isCheckoutConfigured && (
        <div className="border-b border-emerald-200 bg-emerald-50/90 px-4 py-2 text-center text-xs text-emerald-950">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-2">
            <span className="font-medium">
              {locale === 'zh'
                ? `首发早鸟（限前 ${LAUNCH_PROMO.maxRedemptions} 名）：Pro 终身版立减 $20，结账仅 $${LAUNCH_PROMO.promoUsd}`
                : `Launch deal (first ${LAUNCH_PROMO.maxRedemptions} buyers): Pro Lifetime $${LAUNCH_PROMO.promoUsd} (reg. $${LAUNCH_PROMO.regularUsd})`}
            </span>
            <button
              type="button"
              onClick={handleCopyPromo}
              className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              {bannerCopied ? (
                <Check className="h-3 w-3 text-emerald-600" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>{bannerCopied ? t.copied : LAUNCH_PROMO.code}</span>
            </button>
            <button
              type="button"
              onClick={openUpgradeModal}
              className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
            >
              {locale === 'zh' ? '立即抢购 →' : 'Claim deal →'}
            </button>
          </div>
        </div>
      )}

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pt-10 pb-6 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              {t.heroTitle}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {t.heroSubtitle}
            </p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{t.heroPrivacyNote}</span>
            </div>
          </div>
        </section>

        {/* Interactive Workbench */}
        <section
          id="workbench"
          className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
        >
          {/* Tabs */}
          <div className="mb-5 flex items-center gap-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab('scrub')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === 'scrub'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>{t.tabScrub}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('restore')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                activeTab === 'restore'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t.tabRestore}</span>
            </button>
          </div>

          {activeTab === 'scrub' ? (
            <div className="grid gap-6 lg:grid-cols-[310px_1fr]">
              <RuleSidebar
                locale={locale}
                t={t}
                mode={mode}
                onModeChange={setMode}
                enabledCategories={enabledCategories}
                onToggleCategory={handleToggleCategory}
                onApplyPreset={handleApplyPreset}
                piiCounts={processed.piiCounts}
                hygiene={hygiene}
                onHygieneChange={setHygiene}
                customRules={customRules}
                onAddCustomRule={handleAddCustomRule}
                onToggleCustomRule={handleToggleCustomRule}
                onDeleteCustomRule={handleDeleteCustomRule}
                isPro={isPro}
                onOpenUpgrade={openUpgradeModal}
              />

              <div className="min-w-0 space-y-5">
                {/* Input dropzone + paste box */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-medium text-slate-500">
                        {t.trySampleLabel}
                      </span>
                      {SAMPLE_DATASETS.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          onClick={() => {
                            setFilename(sample.filename);
                            setRawInput(sample.content);
                            setImportedVault(null);
                            setHygiene((prev) => ({ ...prev, excludedColumns: [] }));
                          }}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            filename === sample.filename
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                          }`}
                        >
                          {locale === 'en' ? sample.labelEn : sample.labelZh}
                        </button>
                      ))}
                    </div>

                    {rawInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setRawInput('');
                          setFilename('pasted-data.csv');
                          setImportedVault(null);
                          setHygiene((prev) => ({ ...prev, excludedColumns: [] }));
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{t.clearInput}</span>
                      </button>
                    )}
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      handleLoadFile(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed px-4 py-3 transition ${
                      dragging
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.tsv,.json,.txt,.log"
                      className="hidden"
                      onChange={(e) => handleLoadFile(e.target.files?.[0])}
                    />
                    <div className="flex items-center gap-3">
                      <FileUp className="h-5 w-5 text-slate-500" />
                      <div>
                        <p className="text-xs font-semibold text-slate-800">{t.dropzoneTitle}</p>
                        <p className="text-[11px] text-slate-500">{t.dropzoneSubtitle}</p>
                      </div>
                    </div>
                    {filename && (
                      <span className="hidden rounded bg-white px-2 py-1 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200 sm:inline-block">
                        {t.loadedFile}: {filename}
                      </span>
                    )}
                  </div>

                  <textarea
                    value={rawInput}
                    onChange={(e) => {
                      setRawInput(e.target.value);
                      setImportedVault(null);
                    }}
                    placeholder={t.pastePlaceholder}
                    rows={5}
                    className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Live output & diff */}
                <PreviewDiffTable
                  t={t}
                  result={processed}
                  mode={mode}
                  isPro={isPro}
                  excludedColumns={hygiene.excludedColumns}
                  onExcludeColumn={(col) =>
                    setHygiene((prev) => ({
                      ...prev,
                      excludedColumns: [...prev.excludedColumns, col],
                    }))
                  }
                  onRestoreColumn={(col) =>
                    setHygiene((prev) => ({
                      ...prev,
                      excludedColumns: prev.excludedColumns.filter((c) => c !== col),
                    }))
                  }
                  onOpenUpgrade={openUpgradeModal}
                  baseFilename={filename}
                />
              </div>
            </div>
          ) : (
            <RestorePanel
              t={t}
              sessionVault={activeVault}
              isPro={isPro}
              onOpenUpgrade={openUpgradeModal}
              onImportVault={(vault) => setImportedVault(vault)}
            />
          )}
        </section>

        <PricingSection
          locale={locale}
          t={t}
          isPro={isPro}
          onOpenLicenseModal={openUpgradeModal}
        />

        <UseCasesSeo locale={locale} t={t} />
      </main>

      <Footer locale={locale} t={t} />

      <LicenseModal
        locale={locale}
        t={t}
        open={licenseModalOpen}
        license={license}
        onClose={() => setLicenseModalOpen(false)}
        onLicenseChange={setLicense}
      />
    </div>
  );
}
