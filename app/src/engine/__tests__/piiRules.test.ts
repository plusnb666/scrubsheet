import { describe, expect, it } from 'vitest';
import {
  chinaIdCheck,
  isValidIpv4,
  luhnCheck,
  validateCustomRegex,
} from '../piiRules';

describe('piiRules validators', () => {
  it('validates credit cards via Luhn checksum', () => {
    expect(luhnCheck('4242 4242 4242 4242')).toBe(true);
    expect(luhnCheck('4111-1111-1111-1111')).toBe(true);
    expect(luhnCheck('4012 8888 8888 1881')).toBe(true);
    expect(luhnCheck('4242 4242 4242 4243')).toBe(false);
    expect(luhnCheck('1111 1111 1111 1111')).toBe(false);
    expect(luhnCheck('123456')).toBe(false);
  });

  it('validates China 18-digit Resident ID checksum & birthdate', () => {
    expect(chinaIdCheck('11010519491231002X')).toBe(true);
    expect(chinaIdCheck('110101199003077758')).toBe(true);
    expect(chinaIdCheck('110105194912310029')).toBe(false);
    expect(chinaIdCheck('11010519491332002X')).toBe(false);
    expect(chinaIdCheck('123456')).toBe(false);
  });

  it('validates IPv4 octet boundaries', () => {
    expect(isValidIpv4('192.168.1.1')).toBe(true);
    expect(isValidIpv4('203.0.113.42')).toBe(true);
    expect(isValidIpv4('256.0.0.1')).toBe(false);
    expect(isValidIpv4('192.168.01.1')).toBe(false);
    expect(isValidIpv4('1.2.3')).toBe(false);
  });

  it('validates custom regex patterns safely', () => {
    expect(validateCustomRegex('ORD-\\d{6}').valid).toBe(true);
    expect(validateCustomRegex('').valid).toBe(false);
    expect(validateCustomRegex('[unclosed').valid).toBe(false);
    expect(validateCustomRegex('a*').valid).toBe(false);
  });
});
