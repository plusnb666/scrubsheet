import { BUILTIN_RULES, type CustomRule, type PiiCategory } from './piiRules';

export type ScrubMode = 'token' | 'mask' | 'redact';

export interface VaultMap {
  version: 1;
  createdAt: string;
  tokenToOriginal: Record<string, string>;
  originalToToken: Record<string, string>;
  counts: Record<string, number>;
  /** Tracks next sequential token index per prefix (e.g. EMAIL -> 3) */
  nextIndex: Record<string, number>;
}

export interface ScrubOptions {
  mode: ScrubMode;
  enabledCategories: Record<PiiCategory, boolean>;
  customRules?: CustomRule[];
}

export interface ScrubResult {
  output: string;
  vault: VaultMap;
  matchesCount: number;
  categoryCounts: Record<string, number>;
}

interface RawMatch {
  start: number;
  end: number;
  value: string;
  category: string;
  tokenPrefix: string;
}

export function createEmptyVault(): VaultMap {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    tokenToOriginal: {},
    originalToToken: {},
    counts: {},
    nextIndex: {},
  };
}

function cloneVault(vault: VaultMap): VaultMap {
  return {
    version: 1,
    createdAt: vault.createdAt,
    tokenToOriginal: { ...vault.tokenToOriginal },
    originalToToken: { ...vault.originalToToken },
    counts: { ...vault.counts },
    nextIndex: { ...vault.nextIndex },
  };
}

function formatMasked(category: string, value: string): string {
  switch (category) {
    case 'email': {
      const atIdx = value.indexOf('@');
      if (atIdx <= 0) return '***@***';
      const local = value.slice(0, atIdx);
      const domain = value.slice(atIdx);
      return `${local[0]}***${domain}`;
    }
    case 'phone': {
      const digits = value.replace(/\D/g, '');
      if (digits.length === 11 && digits.startsWith('1')) {
        return `${digits.slice(0, 3)}****${digits.slice(-4)}`;
      }
      if (digits.length >= 7) {
        return `${digits.slice(0, 2)}${'*'.repeat(Math.max(3, digits.length - 6))}${digits.slice(-4)}`;
      }
      return '****';
    }
    case 'credit_card': {
      const digits = value.replace(/\D/g, '');
      const last4 = digits.slice(-4);
      return `****-****-****-${last4}`;
    }
    case 'ssn': {
      return `***-**-${value.slice(-4)}`;
    }
    case 'cn_id': {
      return `${value.slice(0, 4)}**********${value.slice(-4)}`;
    }
    case 'ip_address': {
      const parts = value.split('.');
      return `${parts[0]}.${parts[1]}.*.*`;
    }
    case 'api_key': {
      if (value.startsWith('Bearer ')) {
        const token = value.slice(7);
        return `Bearer ${token.slice(0, 4)}****${token.slice(-4)}`;
      }
      if (value.length > 10) {
        return `${value.slice(0, 5)}****${value.slice(-4)}`;
      }
      return '****';
    }
    default: {
      if (value.length <= 2) return '**';
      return `${value[0]}${'*'.repeat(Math.min(6, value.length - 2))}${value.slice(-1)}`;
    }
  }
}

function getOrCreateToken(vault: VaultMap, prefix: string, original: string): string {
  const existing = vault.originalToToken[original];
  if (existing) {
    return existing;
  }
  const idx = (vault.nextIndex[prefix] ?? 0) + 1;
  vault.nextIndex[prefix] = idx;
  const token = `<<${prefix}_${String(idx).padStart(3, '0')}>>`;
  vault.originalToToken[original] = token;
  vault.tokenToOriginal[token] = original;
  return token;
}

function sanitizeCustomPrefix(name: string): string {
  const cleaned = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned ? `CUSTOM_${cleaned.slice(0, 16)}` : 'CUSTOM';
}

function collectMatches(text: string, options: ScrubOptions): RawMatch[] {
  const matches: RawMatch[] = [];

  for (const rule of BUILTIN_RULES) {
    if (!options.enabledCategories[rule.id]) continue;
    for (const regex of rule.createRegex()) {
      regex.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const value = m[0];
        if (!value) {
          regex.lastIndex += 1;
          continue;
        }
        if (rule.validate && !rule.validate(value)) {
          continue;
        }
        matches.push({
          start: m.index,
          end: m.index + value.length,
          value,
          category: rule.id,
          tokenPrefix: rule.tokenPrefix,
        });
      }
    }
  }

  for (const custom of options.customRules ?? []) {
    if (!custom.enabled || !custom.pattern.trim()) continue;
    try {
      const regex = new RegExp(custom.pattern, 'g');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(text)) !== null) {
        const value = m[0];
        if (!value) {
          // Guard against zero-length matches causing infinite loops
          regex.lastIndex += 1;
          continue;
        }
        matches.push({
          start: m.index,
          end: m.index + value.length,
          value,
          category: `custom:${custom.id}`,
          tokenPrefix: sanitizeCustomPrefix(custom.name),
        });
      }
    } catch {
      // Skip invalid custom regex safely
      continue;
    }
  }

  if (matches.length <= 1) return matches;

  // Sort by start offset ascending; for same start, longest match wins.
  matches.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return b.end - a.end;
  });

  // Resolve overlaps greedily: keep earlier/longer match, discard overlapping shorter ones.
  const resolved: RawMatch[] = [];
  let cursor = -1;
  for (const match of matches) {
    if (match.start >= cursor) {
      resolved.push(match);
      cursor = match.end;
    }
  }
  return resolved;
}

export function scrubText(
  input: string,
  options: ScrubOptions,
  existingVault?: VaultMap
): ScrubResult {
  const vault = existingVault ? cloneVault(existingVault) : createEmptyVault();
  const categoryCounts: Record<string, number> = {};

  if (!input) {
    return { output: '', vault, matchesCount: 0, categoryCounts };
  }

  const matches = collectMatches(input, options);
  if (matches.length === 0) {
    return { output: input, vault, matchesCount: 0, categoryCounts };
  }

  const chunks: string[] = [];
  let lastIndex = 0;

  for (const match of matches) {
    if (match.start > lastIndex) {
      chunks.push(input.slice(lastIndex, match.start));
    }

    let replacement: string;
    if (options.mode === 'token') {
      replacement = getOrCreateToken(vault, match.tokenPrefix, match.value);
    } else if (options.mode === 'mask') {
      replacement = formatMasked(match.category, match.value);
    } else {
      replacement = `[REDACTED_${match.tokenPrefix}]`;
    }

    chunks.push(replacement);
    lastIndex = match.end;
    categoryCounts[match.category] = (categoryCounts[match.category] ?? 0) + 1;
    vault.counts[match.category] = (vault.counts[match.category] ?? 0) + 1;
  }

  if (lastIndex < input.length) {
    chunks.push(input.slice(lastIndex));
  }

  return {
    output: chunks.join(''),
    vault,
    matchesCount: matches.length,
    categoryCounts,
  };
}

export interface RehydrateResult {
  output: string;
  restoredCount: number;
  unknownTokens: string[];
}

export function rehydrateText(input: string, vault: VaultMap): RehydrateResult {
  if (!input) {
    return { output: '', restoredCount: 0, unknownTokens: [] };
  }

  let restoredCount = 0;
  const unknownSet = new Set<string>();

  const output = input.replace(/<<[A-Z0-9_]+_\d{3,}>>/g, (token) => {
    const original = vault.tokenToOriginal[token];
    if (original !== undefined) {
      restoredCount += 1;
      return original;
    }
    unknownSet.add(token);
    return token;
  });

  return {
    output,
    restoredCount,
    unknownTokens: Array.from(unknownSet),
  };
}

export function parseVaultJson(raw: string): VaultMap | null {
  try {
    const parsed = JSON.parse(raw) as Partial<VaultMap>;
    if (!parsed || typeof parsed !== 'object' || !parsed.tokenToOriginal) {
      return null;
    }
    if (typeof parsed.tokenToOriginal !== 'object' || Array.isArray(parsed.tokenToOriginal)) {
      return null;
    }
    return {
      version: 1,
      createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      tokenToOriginal: parsed.tokenToOriginal as Record<string, string>,
      originalToToken:
        parsed.originalToToken && typeof parsed.originalToToken === 'object'
          ? (parsed.originalToToken as Record<string, string>)
          : {},
      counts:
        parsed.counts && typeof parsed.counts === 'object'
          ? (parsed.counts as Record<string, number>)
          : {},
      nextIndex:
        parsed.nextIndex && typeof parsed.nextIndex === 'object'
          ? (parsed.nextIndex as Record<string, number>)
          : {},
    };
  } catch {
    return null;
  }
}
