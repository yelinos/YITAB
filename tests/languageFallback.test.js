import { describe, expect, test } from 'bun:test';

import { getSupportedLanguageCode } from '../src/lib/translations';

describe('language fallback', () => {
  test('preserves supported BCP-47 tags', () => {
    expect(getSupportedLanguageCode('zh-CN')).toBe('zh_CN');
    expect(getSupportedLanguageCode('en-GB')).toBe('en_GB');
  });

  test('maps bare zh / Chinese locales to zh_CN', () => {
    expect(getSupportedLanguageCode('zh')).toBe('zh_CN');
    expect(getSupportedLanguageCode('zh-Hans-CN')).toBe('zh_CN');
    expect(getSupportedLanguageCode('zh-TW')).toBe('zh_CN');
  });

  test('maps all English variants to en_GB', () => {
    expect(getSupportedLanguageCode('en')).toBe('en_GB');
    expect(getSupportedLanguageCode('en-US')).toBe('en_GB');
  });

  test('falls back for unsupported languages and bad input', () => {
    expect(getSupportedLanguageCode('fr-FR')).toBe('en_GB');
    expect(getSupportedLanguageCode('ja')).toBe('en_GB');
    expect(getSupportedLanguageCode(undefined)).toBe('en_GB');
    expect(getSupportedLanguageCode(null)).toBe('en_GB');
    expect(getSupportedLanguageCode('')).toBe('en_GB');
  });

  test('honours custom fallback for unknown primaries', () => {
    expect(getSupportedLanguageCode('de', 'zh_CN')).toBe('zh_CN');
  });
});
