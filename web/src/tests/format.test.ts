import { describe, expect, it } from 'vitest';
import { formatDate, formatMoney, truncateMiddle } from '../lib/format';
import { detectPlatform } from '../lib/platform';

describe('formatMoney', () => {
  it('formats whole-dollar cents without decimals', () => {
    expect(formatMoney(2900, 'USD')).toContain('29');
  });
  it('formats zero', () => {
    expect(formatMoney(0, 'USD')).toContain('0');
  });
});

describe('formatDate', () => {
  it('returns an em dash for missing dates', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
  });
});

describe('truncateMiddle', () => {
  it('keeps short strings intact', () => {
    expect(truncateMiddle('abc')).toBe('abc');
  });
  it('truncates long hashes', () => {
    const out = truncateMiddle('a'.repeat(64));
    expect(out.length).toBeLessThan(64);
    expect(out).toContain('…');
  });
});

describe('detectPlatform', () => {
  it('detects Windows x64', () => {
    const nav = { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', platform: 'Win32' } as Navigator;
    expect(detectPlatform(nav)).toEqual({ os: 'windows', arch: 'x64' });
  });
  it('detects macOS arm64', () => {
    const nav = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) arm64', platform: 'MacIntel' } as Navigator;
    expect(detectPlatform(nav)).toEqual({ os: 'macos', arch: 'arm64' });
  });
});
