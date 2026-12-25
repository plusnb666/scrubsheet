import { FREE_ROW_LIMIT } from '../config/commerce';
import {
  createEmptyVault,
  scrubText,
  type ScrubOptions,
  type VaultMap,
} from './scrubber';

export type DatasetFormat = 'csv' | 'tsv' | 'json' | 'text';

export interface HygieneOptions {
  trimWhitespace: boolean;
  dropEmptyRows: boolean;
  deduplicateRows: boolean;
  normalizeEmails: boolean;
  excludedColumns: string[];
}

export interface ProcessOptions extends ScrubOptions {
  hygiene: HygieneOptions;
  isPro: boolean;
  format?: DatasetFormat;
}

export interface ProcessedDataset {
  format: DatasetFormat;
  headers: string[];
  originalHeaders: string[];
  rows: string[][];
  originalRowsPreview: string[][];
  rawScrubbedText: string;
  totalRows: number;
  processedRows: number;
  truncatedRows: number;
  duplicatesRemoved: number;
  emptyRowsRemoved: number;
  piiCounts: Record<string, number>;
  totalPiiMatches: number;
  vault: VaultMap;
  durationMs: number;
}

const EMAIL_EXACT_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function detectDelimiter(text: string): ',' | '\t' {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const tabCount = (firstLine.match(/\t/g) ?? []).length;
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  return tabCount > commaCount ? '\t' : ',';
}

/**
 * RFC-4180 compliant CSV/TSV parser supporting quoted fields, escaped quotes (""),
 * and embedded commas/newlines inside quotes.
 */
export function parseDelimited(text: string, delimiter?: ',' | '\t'): string[][] {
  if (!text) return [];
  const delim = delimiter ?? detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === delim) {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  // Push trailing field/row unless the file ended cleanly with a newline
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function serializeCsv(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = cell ?? '';
          if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
            return `"${s.replace(/"/g, '""')}"`;
          }
          return s;
        })
        .join(',')
    )
    .join('\n');
}

export function parseJsonInput(
  text: string
): { headers: string[]; rows: string[][] } | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('[')) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    if (!parsed.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
      return null;
    }

    const headerSet = new Set<string>();
    for (const item of parsed as Record<string, unknown>[]) {
      for (const key of Object.keys(item)) {
        headerSet.add(key);
      }
    }
    const headers = Array.from(headerSet);
    const rows = (parsed as Record<string, unknown>[]).map((item) =>
      headers.map((h) => {
        const val = item[h];
        if (val === null || val === undefined) return '';
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val);
      })
    );
    return { headers, rows };
  } catch {
    return null;
  }
}

export function serializeRowsToJson(headers: string[], rows: string[][]): string {
  const objects = rows.map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] ?? '';
    });
    return obj;
  });
  return JSON.stringify(objects, null, 2);
}

export function detectFormat(text: string, filename?: string): DatasetFormat {
  if (filename) {
    const lower = filename.toLowerCase();
    if (lower.endsWith('.json')) return 'json';
    if (lower.endsWith('.tsv')) return 'tsv';
    if (lower.endsWith('.csv')) return 'csv';
    if (lower.endsWith('.log') || lower.endsWith('.txt')) return 'text';
  }
  const trimmed = text.trim();
  if (trimmed.startsWith('[') && parseJsonInput(trimmed)) {
    return 'json';
  }
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 2) {
    const tabCount = (lines[0].match(/\t/g) ?? []).length;
    const commaCount = (lines[0].match(/,/g) ?? []).length;
    if (tabCount >= 1 && tabCount >= commaCount) return 'tsv';
    if (commaCount >= 1) return 'csv';
  }
  return 'text';
}

export function processDataset(
  rawInput: string,
  options: ProcessOptions,
  filename?: string
): ProcessedDataset {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const format = options.format ?? detectFormat(rawInput, filename);
  let vault = createEmptyVault();
  const piiCounts: Record<string, number> = {};
  let totalPiiMatches = 0;

  if (!rawInput.trim()) {
    return {
      format,
      headers: [],
      originalHeaders: [],
      rows: [],
      originalRowsPreview: [],
      rawScrubbedText: '',
      totalRows: 0,
      processedRows: 0,
      truncatedRows: 0,
      duplicatesRemoved: 0,
      emptyRowsRemoved: 0,
      piiCounts: {},
      totalPiiMatches: 0,
      vault,
      durationMs: 0,
    };
  }

  if (format === 'text') {
    const lines = rawInput.split(/\r?\n/);
    const totalRows = lines.length;
    const cap = options.isPro ? totalRows : Math.min(totalRows, FREE_ROW_LIMIT);
    const truncatedRows = Math.max(0, totalRows - cap);
    const slice = lines.slice(0, cap).join('\n');
    const scrubbed = scrubText(slice, options, vault);
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      format: 'text',
      headers: [],
      originalHeaders: [],
      rows: [],
      originalRowsPreview: [],
      rawScrubbedText: scrubbed.output,
      totalRows,
      processedRows: cap,
      truncatedRows,
      duplicatesRemoved: 0,
      emptyRowsRemoved: 0,
      piiCounts: scrubbed.categoryCounts,
      totalPiiMatches: scrubbed.matchesCount,
      vault: scrubbed.vault,
      durationMs: Math.max(0, Number((end - start).toFixed(1))),
    };
  }

  // Tabular processing (CSV / TSV / JSON array)
  let rawHeaders: string[] = [];
  let rawRows: string[][] = [];

  if (format === 'json') {
    const parsedJson = parseJsonInput(rawInput);
    if (parsedJson) {
      rawHeaders = parsedJson.headers;
      rawRows = parsedJson.rows;
    } else {
      // Fallback to text scrubbing if JSON isn't an array of objects
      const scrubbed = scrubText(rawInput, options, vault);
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return {
        format: 'text',
        headers: [],
        originalHeaders: [],
        rows: [],
        originalRowsPreview: [],
        rawScrubbedText: scrubbed.output,
        totalRows: rawInput.split(/\r?\n/).length,
        processedRows: rawInput.split(/\r?\n/).length,
        truncatedRows: 0,
        duplicatesRemoved: 0,
        emptyRowsRemoved: 0,
        piiCounts: scrubbed.categoryCounts,
        totalPiiMatches: scrubbed.matchesCount,
        vault: scrubbed.vault,
        durationMs: Math.max(0, Number((end - start).toFixed(1))),
      };
    }
  } else {
    const delim = format === 'tsv' ? '\t' : detectDelimiter(rawInput);
    const parsed = parseDelimited(rawInput, delim);
    if (parsed.length === 0) {
      return {
        format,
        headers: [],
        originalHeaders: [],
        rows: [],
        originalRowsPreview: [],
        rawScrubbedText: '',
        totalRows: 0,
        processedRows: 0,
        truncatedRows: 0,
        duplicatesRemoved: 0,
        emptyRowsRemoved: 0,
        piiCounts: {},
        totalPiiMatches: 0,
        vault,
        durationMs: 0,
      };
    }
    rawHeaders = parsed[0].map((h) => (options.hygiene.trimWhitespace ? h.trim() : h));
    rawRows = parsed.slice(1);
  }

  const totalRows = rawRows.length;
  const maxRows = options.isPro ? totalRows : Math.min(totalRows, FREE_ROW_LIMIT);
  const truncatedRows = Math.max(0, totalRows - maxRows);
  const workingRows = rawRows.slice(0, maxRows);

  // Determine kept column indices
  const excludedSet = new Set(options.hygiene.excludedColumns);
  const keptIndices: number[] = [];
  const headers: string[] = [];
  rawHeaders.forEach((h, i) => {
    if (!excludedSet.has(h)) {
      keptIndices.push(i);
      headers.push(h);
    }
  });

  let emptyRowsRemoved = 0;
  let duplicatesRemoved = 0;
  const seen = new Set<string>();
  const cleanedRows: string[][] = [];
  const originalRowsPreview: string[][] = [];

  for (const row of workingRows) {
    const projected = keptIndices.map((idx) => {
      let cell = row[idx] ?? '';
      if (options.hygiene.trimWhitespace) {
        cell = cell.trim();
      }
      if (options.hygiene.normalizeEmails && EMAIL_EXACT_RE.test(cell)) {
        cell = cell.toLowerCase();
      }
      return cell;
    });

    if (options.hygiene.dropEmptyRows && projected.every((cell) => cell.trim() === '')) {
      emptyRowsRemoved += 1;
      continue;
    }

    if (options.hygiene.deduplicateRows) {
      const key = JSON.stringify(projected);
      if (seen.has(key)) {
        duplicatesRemoved += 1;
        continue;
      }
      seen.add(key);
    }

    originalRowsPreview.push(projected);

    const scrubbedRow = projected.map((cell) => {
      const res = scrubText(cell, options, vault);
      vault = res.vault;
      totalPiiMatches += res.matchesCount;
      for (const [cat, count] of Object.entries(res.categoryCounts)) {
        piiCounts[cat] = (piiCounts[cat] ?? 0) + count;
      }
      return res.output;
    });

    cleanedRows.push(scrubbedRow);
  }

  const rawScrubbedText =
    format === 'json'
      ? serializeRowsToJson(headers, cleanedRows)
      : serializeCsv([headers, ...cleanedRows]);

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    format,
    headers,
    originalHeaders: rawHeaders,
    rows: cleanedRows,
    originalRowsPreview,
    rawScrubbedText,
    totalRows,
    processedRows: cleanedRows.length,
    truncatedRows,
    duplicatesRemoved,
    emptyRowsRemoved,
    piiCounts,
    totalPiiMatches,
    vault,
    durationMs: Math.max(0, Number((end - start).toFixed(1))),
  };
}
