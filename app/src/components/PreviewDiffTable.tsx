import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  EyeOff,
  FileJson,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Table2,
} from 'lucide-react';
import type { ProcessedDataset } from '../engine/csvEngine';
import { serializeRowsToJson } from '../engine/csvEngine';
import type { ScrubMode } from '../engine/scrubber';
import type { Translations } from '../i18n/translations';

interface PreviewDiffTableProps {
  t: Translations;
  result: ProcessedDataset;
  mode: ScrubMode;
  isPro: boolean;
  excludedColumns: string[];
  onExcludeColumn: (col: string) => void;
  onRestoreColumn: (col: string) => void;
  onOpenUpgrade: () => void;
  baseFilename: string;
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function highlightScrubbedText(text: string) {
  const parts = text.split(/(<<[A-Z0-9_]+_\d{3,}>>|\[REDACTED_[A-Z0-9_]+\])/g);
  return parts.map((part, idx) => {
    if (/^<<[A-Z0-9_]+_\d{3,}>>$/.test(part)) {
      return (
        <span key={idx} className="scrub-token">
          {part}
        </span>
      );
    }
    if (/^\[REDACTED_[A-Z0-9_]+\]$/.test(part)) {
      return (
        <span key={idx} className="scrub-mask">
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function PreviewDiffTable({
  t,
  result,
  mode,
  isPro,
  excludedColumns,
  onExcludeColumn,
  onRestoreColumn,
  onOpenUpgrade,
  baseFilename,
}: PreviewDiffTableProps) {
  const [viewMode, setViewMode] = useState<'table' | 'raw'>('table');
  const [copied, setCopied] = useState(false);

  const hasData = result.totalRows > 0;
  const effectiveView = result.format === 'text' ? 'raw' : viewMode;
  const stem = baseFilename.replace(/\.[^.]+$/, '') || 'scrubbed-data';

  const handleCopy = async () => {
    if (!result.rawScrubbedText) return;
    try {
      await navigator.clipboard.writeText(result.rawScrubbedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored cleanly
    }
  };

  const handleDownloadCsv = () => {
    if (result.format === 'text') {
      downloadFile(result.rawScrubbedText, `${stem}.scrubbed.txt`, 'text/plain;charset=utf-8');
      return;
    }
    downloadFile(result.rawScrubbedText, `${stem}.scrubbed.csv`, 'text/csv;charset=utf-8');
  };

  const handleDownloadJson = () => {
    if (result.format === 'text') {
      const payload = JSON.stringify({ content: result.rawScrubbedText }, null, 2);
      downloadFile(payload, `${stem}.scrubbed.json`, 'application/json;charset=utf-8');
      return;
    }
    const json = serializeRowsToJson(result.headers, result.rows);
    downloadFile(json, `${stem}.scrubbed.json`, 'application/json;charset=utf-8');
  };

  const handleDownloadVault = () => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    const vaultJson = JSON.stringify(result.vault, null, 2);
    downloadFile(vaultJson, `${stem}.vault.json`, 'application/json;charset=utf-8');
  };

  return (
    <div className="space-y-3">
      {/* Live KPI strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">{t.statRows}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
            {result.processedRows.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">{t.statPii}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-amber-700">
            {result.totalPiiMatches.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">{t.statDupes}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-slate-900">
            {result.duplicatesRemoved.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
          <div className="text-[11px] font-medium text-slate-500">{t.statTime}</div>
          <div className="mt-0.5 font-mono text-lg font-semibold text-emerald-700">
            {result.durationMs} ms
          </div>
        </div>
      </div>

      {/* Free tier row cap warning */}
      {result.truncatedRows > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>{t.freeCapWarning(result.processedRows, result.totalRows)}</span>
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

      {/* Action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
          {result.format !== 'text' && (
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                effectiveView === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              <span>{t.viewTable}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('raw')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              effectiveView === 'raw'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{t.viewRaw}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!hasData}
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? t.copied : t.copyOutput}</span>
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>{result.format === 'text' ? 'TXT' : t.downloadCsv}</span>
          </button>

          <button
            type="button"
            disabled={!hasData}
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>{t.downloadJson}</span>
          </button>

          {mode === 'token' && (
            <button
              type="button"
              disabled={!hasData}
              onClick={handleDownloadVault}
              title={isPro ? undefined : t.vaultProNotice}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isPro ? (
                <KeyRound className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              <span>{t.downloadVault}</span>
              {!isPro && (
                <span className="rounded bg-emerald-800 px-1 py-0.5 font-mono text-[9px] text-white">
                  {t.proBadge}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Excluded columns restore chips */}
      {excludedColumns.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span>{t.excludedColumnsLabel}</span>
          {excludedColumns.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => onRestoreColumn(col)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-[11px] text-slate-700 hover:border-emerald-400 hover:text-emerald-700"
            >
              <span>{col}</span>
              <span className="text-emerald-600">+{t.restoreColumn}</span>
            </button>
          ))}
        </div>
      )}

      {/* Preview surface */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {!hasData ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Download className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-700">{t.emptyPreviewTitle}</p>
            <p className="mt-1 max-w-md text-xs text-slate-500">{t.emptyPreviewSubtitle}</p>
          </div>
        ) : effectiveView === 'table' ? (
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50">
                <tr>
                  <th className="border-b border-slate-200 px-3 py-2 font-mono text-[10px] font-medium text-slate-400">
                    #
                  </th>
                  {result.headers.map((header) => (
                    <th
                      key={header}
                      className="border-b border-slate-200 px-3 py-2 font-mono text-[11px] font-semibold whitespace-nowrap text-slate-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>{header}</span>
                        <button
                          type="button"
                          onClick={() => onExcludeColumn(header)}
                          title={t.dropColumnTitle}
                          className="text-slate-300 transition hover:text-red-500"
                        >
                          <EyeOff className="h-3 w-3" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows.slice(0, 100).map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-400">
                      {rowIdx + 1}
                    </td>
                    {row.map((cell, cellIdx) => {
                      const original = result.originalRowsPreview[rowIdx]?.[cellIdx];
                      const changed = original !== undefined && original !== cell;
                      return (
                        <td
                          key={cellIdx}
                          className={`max-w-[260px] truncate px-3 py-2 font-mono text-[11px] whitespace-nowrap ${
                            changed ? 'bg-emerald-50/40 text-slate-900' : 'text-slate-700'
                          }`}
                          title={cell}
                        >
                          {changed ? highlightScrubbedText(cell) : cell}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <pre className="max-h-[420px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-100">
            {highlightScrubbedText(result.rawScrubbedText)}
          </pre>
        )}
      </div>
    </div>
  );
}
