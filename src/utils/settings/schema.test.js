import { describe, expect, test } from 'bun:test';
import {
  SETTINGS_BACKUP_VERSION,
  createSettingsBackup,
  normalizeSettingsBackup,
} from './schema';

describe('settings backup schema', () => {
  test('accepts the versioned format and normalizes primitive values', () => {
    const result = normalizeSettingsBackup({
      version: SETTINGS_BACKUP_VERSION,
      settings: { background: true, screenScale: 125 },
    });

    expect(result).toEqual({
      ok: true,
      legacy: false,
      settings: { background: 'true', screenScale: '125' },
      ignoredKeys: [],
    });
  });

  test('keeps legacy flat backups compatible', () => {
    const result = normalizeSettingsBackup({ theme: 'dark' });
    expect(result.ok).toBe(true);
    expect(result.legacy).toBe(true);
    expect(result.settings.theme).toBe('dark');
  });

  test('preserves valid JSON strings and serializes structured values', () => {
    const json = '["data:image/png;base64,abc"]';
    const stringResult = normalizeSettingsBackup({ customBackground: json });
    const objectResult = normalizeSettingsBackup({ desktopWidgetsLayout: { time: { x: 0.5 } } });

    expect(stringResult.settings.customBackground).toBe(json);
    expect(objectResult.settings.desktopWidgetsLayout).toBe('{"time":{"x":0.5}}');
  });

  test('ignores legacy runtime keys but rejects unknown keys in versioned backups', () => {
    expect(normalizeSettingsBackup({ theme: 'auto', firstRun: 'true' })).toMatchObject({
      ok: true,
      settings: { theme: 'auto' },
      ignoredKeys: ['firstRun'],
    });
    expect(normalizeSettingsBackup({
      version: SETTINGS_BACKUP_VERSION,
      settings: { injectedKey: 'value' },
    })).toMatchObject({
      ok: false,
      reason: 'unknown_key',
      key: 'injectedKey',
    });
  });

  test('rejects invalid types, ranges and future versions', () => {
    expect(normalizeSettingsBackup({ background: 'yes' }).ok).toBe(false);
    expect(normalizeSettingsBackup({ screenScale: 500 }).ok).toBe(false);
    expect(
      normalizeSettingsBackup({ version: SETTINGS_BACKUP_VERSION + 1, settings: { theme: 'auto' } }),
    ).toMatchObject({ ok: false, reason: 'unsupported_version' });
  });

  test('exports only valid whitelisted settings with an explicit version', () => {
    expect(createSettingsBackup({ theme: 'auto', firstRun: 'true', unknown: 'x' })).toEqual({
      version: SETTINGS_BACKUP_VERSION,
      settings: { theme: 'auto' },
    });
  });
});
