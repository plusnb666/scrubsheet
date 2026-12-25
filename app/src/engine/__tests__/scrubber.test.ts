import { describe, expect, it } from 'vitest';
import type { PiiCategory } from '../piiRules';
import { parseVaultJson, rehydrateText, scrubText } from '../scrubber';

const ALL_ENABLED: Record<PiiCategory, boolean> = {
  email: true,
  phone: true,
  credit_card: true,
  ssn: true,
  cn_id: true,
  ip_address: true,
  api_key: true,
};

describe('scrubber engine', () => {
  it('deterministically tokenizes and round-trip restores values', () => {
    const input =
      'Alice alice@acme.test repeated alice@acme.test card 4242 4242 4242 4242 ip 203.0.113.42';
    const scrubbed = scrubText(input, { mode: 'token', enabledCategories: ALL_ENABLED });

    expect(scrubbed.output).toContain('<<EMAIL_001>>');
    expect(scrubbed.output).not.toContain('alice@acme.test');
    expect(scrubbed.output.match(/<<EMAIL_001>>/g)?.length).toBe(2);
    expect(scrubbed.output).toContain('<<CARD_001>>');
    expect(scrubbed.output).toContain('<<IP_001>>');

    const restored = rehydrateText(
      `Summary for <<EMAIL_001>> paying via <<CARD_001>> from <<IP_001>>`,
      scrubbed.vault
    );
    expect(restored.output).toBe(
      'Summary for alice@acme.test paying via 4242 4242 4242 4242 from 203.0.113.42'
    );
    expect(restored.restoredCount).toBe(3);
    expect(restored.unknownTokens).toEqual([]);
  });

  it('catches OpenAI, GitHub, AWS, Stripe, JWT, and Bearer secrets', () => {
    const log = [
      'key=sk-proj-DEMO9f8a7b6c5d4e3f2a1b0c9d8e7f6a',
      'gh=ghp_DEMO1234567890abcdef1234567890',
      'aws=AKIAIOSFODNN7EXAMPLE',
      'stripe=sk_test_51DEMO00000000000000000000',
      'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRlbW8gVXNlciJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    ].join('\n');

    const res = scrubText(log, { mode: 'redact', enabledCategories: ALL_ENABLED });
    expect(res.output).not.toContain('sk-proj-DEMO');
    expect(res.output).not.toContain('ghp_DEMO');
    expect(res.output).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(res.output).not.toContain('sk_test_51DEMO');
    expect(res.output).not.toContain('eyJhbGciOiJIUzI1NiIs');
    expect(res.matchesCount).toBe(5);
  });

  it('masks values cleanly in mask mode', () => {
    const text = 'Contact alice@acme.test or 13800138000, ID 11010519491231002X, card 4242 4242 4242 4242';
    const res = scrubText(text, { mode: 'mask', enabledCategories: ALL_ENABLED });
    expect(res.output).toContain('a***@acme.test');
    expect(res.output).toContain('138****8000');
    expect(res.output).toContain('1101**********002X');
    expect(res.output).toContain('****-****-****-4242');
  });

  it('supports custom regex rules and ignores invalid regex safely', () => {
    const text = 'Order ORD-123456 placed by dev@acme.test';
    const res = scrubText(text, {
      mode: 'token',
      enabledCategories: ALL_ENABLED,
      customRules: [
        { id: '1', name: 'ORDER_ID', pattern: 'ORD-\\d{6}', enabled: true },
        { id: '2', name: 'BROKEN', pattern: '[invalid', enabled: true },
      ],
    });
    expect(res.output).toContain('<<CUSTOM_ORDER_ID_001>>');
    expect(res.output).toContain('<<EMAIL_001>>');
  });

  it('rejects malformed vault JSON', () => {
    expect(parseVaultJson('not json')).toBeNull();
    expect(parseVaultJson('{}')).toBeNull();
    expect(
      parseVaultJson('{"version":1,"tokenToOriginal":{"<<EMAIL_001>>":"a@b.com"}}')
    ).not.toBeNull();
  });
});
