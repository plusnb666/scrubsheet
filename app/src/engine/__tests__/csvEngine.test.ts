import { describe, expect, it } from 'vitest';
import {
  parseDelimited,
  parseJsonInput,
  processDataset,
  serializeCsv,
  type HygieneOptions,
} from '../csvEngine';
import type { PiiCategory } from '../piiRules';

const ALL_ENABLED: Record<PiiCategory, boolean> = {
  email: true,
  phone: true,
  credit_card: true,
  ssn: true,
  cn_id: true,
  ip_address: true,
  api_key: true,
};

const DEFAULT_HYGIENE: HygieneOptions = {
  trimWhitespace: true,
  dropEmptyRows: true,
  deduplicateRows: true,
  normalizeEmails: true,
  excludedColumns: [],
};

describe('csvEngine', () => {
  it('parses RFC-4180 quoted fields, escaped quotes, and embedded newlines', () => {
    const csv = 'id,note\n1,"hello, ""world"""\n2,"line1\nline2"';
    const rows = parseDelimited(csv, ',');
    expect(rows).toEqual([
      ['id', 'note'],
      ['1', 'hello, "world"'],
      ['2', 'line1\nline2'],
    ]);
    expect(serializeCsv(rows)).toBe('id,note\n1,"hello, ""world"""\n2,"line1\nline2"');
  });

  it('auto-detects TSV delimiter', () => {
    const tsv = 'id\temail\n1\ta@test.com';
    const rows = parseDelimited(tsv);
    expect(rows).toEqual([
      ['id', 'email'],
      ['1', 'a@test.com'],
    ]);
  });

  it('handles JSON array input and column exclusion', () => {
    const json = JSON.stringify([
      { id: 1, name: 'Alice', email: 'alice@test.com' },
      { id: 2, name: 'Bob', email: 'bob@test.com', extra: 'ok' },
    ]);
    const parsed = parseJsonInput(json);
    expect(parsed?.headers).toEqual(['id', 'name', 'email', 'extra']);

    const processed = processDataset(json, {
      mode: 'token',
      enabledCategories: ALL_ENABLED,
      hygiene: { ...DEFAULT_HYGIENE, excludedColumns: ['extra'] },
      isPro: false,
    });
    expect(processed.format).toBe('json');
    expect(processed.headers).toEqual(['id', 'name', 'email']);
    expect(processed.totalPiiMatches).toBe(2);
  });

  it('deduplicates, removes empty rows, and enforces 500-row free cap', () => {
    const lines = ['id,email'];
    for (let i = 1; i <= 520; i++) {
      lines.push(`${i},user${i}@demo.test`);
    }
    const bigCsv = lines.join('\n');

    const freeRes = processDataset(bigCsv, {
      mode: 'mask',
      enabledCategories: ALL_ENABLED,
      hygiene: DEFAULT_HYGIENE,
      isPro: false,
    });
    expect(freeRes.totalRows).toBe(520);
    expect(freeRes.processedRows).toBe(500);
    expect(freeRes.truncatedRows).toBe(20);

    const proRes = processDataset(bigCsv, {
      mode: 'mask',
      enabledCategories: ALL_ENABLED,
      hygiene: DEFAULT_HYGIENE,
      isPro: true,
    });
    expect(proRes.processedRows).toBe(520);
    expect(proRes.truncatedRows).toBe(0);
  });
});
