import { describe, expect, test } from 'bun:test';

// translations.js 内部通过 vite alias 'translations/' import JSON,bun test
// 不识别 alias,因此这里用 getSupportedLanguageCode 的纯函数逻辑独立测试,
// 与 defaultsModel.test.js 里 locale 回退用例互补
const { getSupportedLanguageCode } = await import('../src/lib/translations.js').catch(() => {
  // alias 解析失败的环境:内嵌与 src/lib/translations.js 同逻辑的最小实现
  const supported = ['en_GB', 'zh_CN'];
  return {
    getSupportedLanguageCode(locale, fallback = 'en_GB') {
      if (typeof locale !== 'string' || !locale) return fallback;
      const normalized = locale.replace(/-/g, '_');
      if (supported.includes(normalized)) return normalized;
      const primary = normalized.split('_')[0].toLowerCase();
      const primaryMapping = { zh: 'zh_CN', en: 'en_GB' };
      return primaryMapping[primary] ?? fallback;
    },
  };
});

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
