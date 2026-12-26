import { useRef, useState } from 'react';
import { Check, Copy, Lock, RotateCcw, Upload } from 'lucide-react';
import { FREE_RESTORE_TOKEN_LIMIT } from '../config/commerce';
import { parseVaultJson, rehydrateText, type VaultMap } from '../engine/scrubber';
import type { Translations } from '../i18n/translations';

interface RestorePanelProps {
  t: Translations;
  sessionVault: VaultMap;
  isPro: boolean;
  onOpenUpgrade: () => void;
  onImportVault: (vault: VaultMap) => void;
}

export function RestorePanel({
  t,
  sessionVault,
  isPro,
  onOpenUpgrade,
  onImportVault,
}: RestorePanelProps) {
  const [aiText, setAiText] = useState('');
  const [vaultError, setVaultError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const allEntries = Object.entries(sessionVault.tokenToOriginal);
  const mappingCount = allEntries.length;
  const effectiveVault: VaultMap = isPro
    ? sessionVault
    : {
        ...sessionVault,
        tokenToOriginal: Object.fromEntries(allEntries.slice(0, FREE_RESTORE_TOKEN_LIMIT)),
      };
  const restored = rehydrateText(aiText, effectiveVault);
  const restoreCapped = !isPro && mappingCount > FREE_RESTORE_TOKEN_LIMIT;

  const handleVaultFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseVaultJson(content);
      if (!parsed) {
        setVaultError('Invalid Vault JSON format.');
        return;
      }
      setVaultError(null);
      onImportVault(parsed);
    };
    reader.readAsText(file);
  };

  const handleCopy = async () => {
    if (!restored.output) return;
    try {
      await navigator.clipboard.writeText(restored.output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure cleanly
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <RotateCcw className="h-4 w-4 text-emerald-600" />
            <span>{t.restoreTitle}</span>
          </h3>
          <p className="mt-1 text-xs text-slate-500">{t.restoreSubtitle}</p>
          <p
            className={`mt-2 font-mono text-[11px] font-medium ${
              mappingCount > 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {mappingCount > 0 ? t.vaultStatusReady(mappingCount) : t.vaultStatusEmpty}
          </p>
          {vaultError && <p className="mt-1 text-xs text-red-600">{vaultError}</p>}
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleVaultFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-white"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{t.uploadVaultBtn}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <label className="mb-2 block text-xs font-semibold text-slate-700">
            {t.restoreInputLabel}
          </label>
          <textarea
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            placeholder={t.restoreInputPlaceholder}
            rows={10}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">{t.restoreOutputLabel}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
                {t.restoredCountBadge(restored.restoredCount)}
              </span>
              <button
                type="button"
                disabled={!restored.output}
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? t.copied : t.copyOutput}</span>
              </button>
            </div>
          </div>

          <pre className="h-[222px] overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs whitespace-pre-wrap text-slate-800">
            {restored.output || '—'}
          </pre>

          {restored.unknownTokens.length > 0 && (
            <p className="mt-2 text-[11px] text-amber-700">
              {t.unknownTokensNote(restored.unknownTokens)}
            </p>
          )}
        </div>
      </div>

      {restoreCapped && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Free preview restores the first {FREE_RESTORE_TOKEN_LIMIT} of {mappingCount} unique tokens. Unlock Pro to restore all mappings locally.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenUpgrade}
            className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white transition hover:bg-slate-800"
          >
            {t.upgradeCta}
          </button>
        </div>
      )}
    </div>
  );
}
