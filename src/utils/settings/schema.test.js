import { describe, expect, test } from 'bun:test';
import {
  SETTINGS_BACKUP_VERSION,
  createSettingsBackup,
  isAllowedSettingKey,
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

  test('imports older backups while dropping retired animation controls', () => {
    const settings = {
      theme: 'dark', animations: 'false', animationSpeed: 'invalid',
      animSearchHoverStyle: 'spin', animSearchHoverSpeed: 3,
      animPresetCandyFloatSpeed: 2, searchAnimation: 'bounce',
    };
    for (const payload of [settings, { version: SETTINGS_BACKUP_VERSION, settings }]) {
      expect(normalizeSettingsBackup(payload)).toMatchObject({
        ok: true,
        settings: { theme: 'dark' },
        ignoredKeys: Object.keys(settings).filter((key) => key !== 'theme'),
      });
    }
    expect(createSettingsBackup(settings).settings).toEqual({ theme: 'dark' });
    expect(isAllowedSettingKey('animSearchHoverSpeed')).toBe(false);
  });

  test('rejects backups with no supported settings after removing animation controls', () => {
    expect(normalizeSettingsBackup({
      version: SETTINGS_BACKUP_VERSION,
      settings: { animationStyle: 'smooth', animations: true },
    })).toMatchObject({ ok: false, reason: 'empty_settings' });
    expect(normalizeSettingsBackup({
      version: SETTINGS_BACKUP_VERSION,
      settings: { theme: 'dark', animUnknownControl: true },
    })).toMatchObject({ ok: false, reason: 'unknown_key', key: 'animUnknownControl' });
  });

  test('excludes startup preview pixels and source revisions from settings backups', () => {
    const backup = createSettingsBackup({
      theme: 'dark',
      backgroundStartupCache: '{"preview":"data:image/jpeg;base64,large"}',
      backgroundSourceRevision: 'runtime-only',
    });
    expect(backup.settings).toEqual({ theme: 'dark' });
  });
});
