export type PiiCategory =
  | 'email'
  | 'phone'
  | 'credit_card'
  | 'ssn'
  | 'cn_id'
  | 'ip_address'
  | 'api_key';

export interface BuiltinRule {
  id: PiiCategory;
  tokenPrefix: string;
  labelEn: string;
  labelZh: string;
  descriptionEn: string;
  descriptionZh: string;
  defaultEnabled: boolean;
  /** Create a fresh global regex instance to avoid shared lastIndex state */
  createRegex: () => RegExp[];
  validate?: (match: string) => boolean;
}

export interface CustomRule {
  id: string;
  name: string;
  pattern: string;
  enabled: boolean;
}

/**
 * Luhn checksum validator to prevent false positives on order IDs and timestamps.
 */
export function luhnCheck(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * China 18-digit Resident ID validator (ISO 7064 MOD 11-2).
 */
export function chinaIdCheck(raw: string): boolean {
  const id = raw.trim().toUpperCase();
  if (!/^\d{17}[\dX]$/.test(id)) return false;

  // Validate embedded birthdate (YYYYMMDD)
  const year = Number(id.slice(6, 10));
  const month = Number(id.slice(10, 12));
  const day = Number(id.slice(12, 14));
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }

  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const checkMap = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    sum += Number(id[i]) * weights[i];
  }
  return checkMap[sum % 11] === id[17];
}

export function isValidIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

export const BUILTIN_RULES: BuiltinRule[] = [
  {
    id: 'email',
    tokenPrefix: 'EMAIL',
    labelEn: 'Email Addresses',
    labelZh: '电子邮箱',
    descriptionEn: 'Standard email addresses across all domains',
    descriptionZh: '标准格式电子邮箱地址',
    defaultEnabled: true,
    createRegex: () => [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g],
  },
  {
    id: 'phone',
    tokenPrefix: 'PHONE',
    labelEn: 'Phone Numbers (US / Intl / CN)',
    labelZh: '电话与手机号 (国际 / 中国)',
    descriptionEn: 'US, international +E.164, and 11-digit China mobile numbers',
    descriptionZh: '美国、国际 +区号及中国大陆 11 位手机号',
    defaultEnabled: true,
    createRegex: () => [
      // China 11-digit mobile number with optional +86 / 86 prefix
      /(?<!\d)(?:\+?86[-\s]?)?1[3-9]\d[-\s]?\d{4}[-\s]?\d{4}(?!\d)/g,
      // US / North America formats
      /(?<!\d)(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}(?!\d)/g,
      // Generic international +E.164
      /(?<!\w)\+\d{1,3}[-\s]?\d{2,4}[-\s]?\d{3,4}[-\s]?\d{3,4}(?!\d)/g,
    ],
    validate: (match) => {
      const digits = match.replace(/\D/g, '');
      return digits.length >= 10 && digits.length <= 15;
    },
  },
  {
    id: 'credit_card',
    tokenPrefix: 'CARD',
    labelEn: 'Credit Cards (Luhn Verified)',
    labelZh: '银行卡号 (Luhn 校验)',
    descriptionEn: '13–19 digit cards validated via Luhn checksum to avoid order ID false positives',
    descriptionZh: '13–19 位卡号，通过 Luhn 算法校验减少误报',
    defaultEnabled: true,
    createRegex: () => [/(?<!\d)(?:\d[ -]?){13,18}\d(?!\d)/g],
    validate: luhnCheck,
  },
  {
    id: 'ssn',
    tokenPrefix: 'SSN',
    labelEn: 'US Social Security Numbers',
    labelZh: '美国社会安全号 (SSN)',
    descriptionEn: 'Standard XXX-XX-XXXX format',
    descriptionZh: '标准 XXX-XX-XXXX 格式',
    defaultEnabled: true,
    createRegex: () => [/\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g],
  },
  {
    id: 'cn_id',
    tokenPrefix: 'CN_ID',
    labelEn: 'China Resident ID (Checksum)',
    labelZh: '中国居民身份证 (18位校验)',
    descriptionEn: '18-digit ID validated with ISO 7064 MOD 11-2 checksum',
    descriptionZh: '18 位身份证号，通过国标校验位与出生日期验证',
    defaultEnabled: true,
    createRegex: () => [/(?<![\dA-Za-z])\d{17}[\dXx](?![\dA-Za-z])/g],
    validate: chinaIdCheck,
  },
  {
    id: 'ip_address',
    tokenPrefix: 'IP',
    labelEn: 'IPv4 Addresses',
    labelZh: 'IPv4 地址',
    descriptionEn: 'Valid dotted-quad IPv4 addresses (0–255 per octet)',
    descriptionZh: '合法点分十进制 IPv4 地址 (每段 0–255)',
    defaultEnabled: true,
    createRegex: () => [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
    validate: isValidIpv4,
  },
  {
    id: 'api_key',
    tokenPrefix: 'API_KEY',
    labelEn: 'API Keys & Secrets',
    labelZh: 'API 密钥与令牌',
    descriptionEn: 'OpenAI, GitHub, AWS, Stripe, Slack tokens, JWTs & Bearer headers',
    descriptionZh: 'OpenAI、GitHub、AWS、Stripe、Slack、JWT 及 Bearer 令牌',
    defaultEnabled: true,
    createRegex: () => [
      // OpenAI / Anthropic style keys
      /\bsk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{20,}\b/g,
      // GitHub tokens
      /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
      /\bgithub_pat_[A-Za-z0-9_]{22,}\b/g,
      // AWS access key ID
      /\bAKIA[0-9A-Z]{16}\b/g,
      // Stripe keys
      /\b(?:pk|sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g,
      // Slack tokens
      /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g,
      // JWT tokens
      /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
      // Bearer tokens
      /\bBearer\s+[A-Za-z0-9._\-+/=]{20,}/g,
    ],
  },
];

export interface CustomRuleValidation {
  valid: boolean;
  error?: string;
}

export function validateCustomRegex(pattern: string): CustomRuleValidation {
  if (!pattern.trim()) {
    return { valid: false, error: 'Pattern cannot be empty.' };
  }
  try {
    const regex = new RegExp(pattern, 'g');
    // Guard against zero-length infinite match patterns
    if (regex.test('')) {
      return { valid: false, error: 'Pattern must not match empty strings.' };
    }
    return { valid: true };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : 'Invalid regular expression.',
    };
  }
}

export type CompliancePresetId = 'llm_safe' | 'gdpr' | 'dev_logs' | 'hr_finance';

export interface CompliancePreset {
  id: CompliancePresetId;
  labelEn: string;
  labelZh: string;
  mode: 'token' | 'mask' | 'redact';
  enabledCategories: PiiCategory[];
}

export const COMPLIANCE_PRESETS: CompliancePreset[] = [
  {
    id: 'llm_safe',
    labelEn: 'LLM Safe (Reversible)',
    labelZh: 'AI 分析安全 (可逆还原)',
    mode: 'token',
    enabledCategories: ['email', 'phone', 'credit_card', 'ssn', 'cn_id', 'ip_address', 'api_key'],
  },
  {
    id: 'gdpr',
    labelEn: 'GDPR Export',
    labelZh: 'GDPR 合规导出',
    mode: 'redact',
    enabledCategories: ['email', 'phone', 'credit_card', 'ssn', 'cn_id', 'ip_address'],
  },
  {
    id: 'dev_logs',
    labelEn: 'Dev Logs / Secrets',
    labelZh: '开发日志 / 密钥清理',
    mode: 'mask',
    enabledCategories: ['api_key', 'ip_address', 'email'],
  },
  {
    id: 'hr_finance',
    labelEn: 'HR & Finance',
    labelZh: '人事与财务报表',
    mode: 'mask',
    enabledCategories: ['email', 'phone', 'credit_card', 'ssn', 'cn_id'],
  },
];
