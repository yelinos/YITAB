import { describe, expect, test } from 'bun:test';
import {
  buildDefaultEntries,
  findMissingDefaultEntries,
  resolveDefaultLanguage,
} from './defaultsModel';

describe('default settings model', () => {
  test('normalizes supported browser locales and falls back safely', () => {
    expect(resolveDefaultLanguage(['fr-FR', 'zh-CN'])).toBe('zh_CN');
    expect(resolveDefaultLanguage(['fr-FR'])).toBe('en_GB');
  });

  test('returns storage-ready string values', () => {
    const entries = Object.fromEntries(buildDefaultEntries(['zh-CN']));
    expect(entries.background).toBe('true');
    expect(entries.searchSize).toBe('100');
    expect(entries.language).toBe('zh_CN');
  });

  test('fills only missing defaults and preserves existing user values', () => {
    const existing = { background: 'false', theme: 'dark', language: 'zh_CN' };
    const missing = Object.fromEntries(findMissingDefaultEntries(existing, ['en-GB']));

    expect(missing).not.toHaveProperty('background');
    expect(missing).not.toHaveProperty('theme');
    expect(missing).not.toHaveProperty('language');
    expect(missing.searchBar).toBe('true');
  });
});
