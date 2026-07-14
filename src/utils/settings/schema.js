import defaultSettings from '../data/default_settings.json';
import languages from '../../i18n/languages.json';

export const SETTINGS_BACKUP_VERSION = 1;

const MAX_STRING_LENGTH = 5_000_000;
const DEFAULT_SCHEMA = new Map(defaultSettings.map(({ name, value }) => [name, typeof value]));
const SUPPORTED_LANGUAGES = new Set(languages.map(({ value }) => value));

const EXTRA_SETTING_TYPES = {
  language: 'string',
  stylePresets: 'json',
  compressUploadImage: 'boolean',
  searchMultiline: 'boolean',
  searchOpenInNewTab: 'boolean',
  searchAccentColor: 'string',
  searchBorderStyle: 'string',
  searchAnimation: 'string',
  searchTextEffect: 'string',
  searchIndicatorStyle: 'string',
  imageEngine: 'string',
  reverseImageEngine: 'string',
  translateEngine: 'string',
  searchPosition: 'string',
  searchPositionCustom: 'json',
  iconPositionCustom: 'json',
  desktopWidgetsLayoutRatio: 'json',
  weatherLocationMode: 'string',
  weatherManualLocation: 'json',
};

const JSON_SETTING_SHAPES = {
  backgroundFilters: 'array',
  customBackground: 'array',
  offlineBackgroundHidden: 'array',
  desktopWidgetsPreset: 'object',
  desktopWidgetsLayout: 'object',
  stylePresets: 'array',
  searchPositionCustom: 'object',
  iconPositionCustom: 'object',
  desktopWidgetsLayoutRatio: 'object',
  weatherManualLocation: 'object',
};

const NUMBER_RANGES = {
  blur: [0, 100],
  brightness: [0, 100],
  brightnessDark: [0, 100],
  backgroundFilterAmount: [0, 100],
  searchSize: [50, 300],
  searchHeight: [24, 80],
  searchLength: [200, 2000],
  searchOpacity: [0, 100],
  searchBlur: [0, 100],
  searchRadius: [0, 100],
  iconSize: [50, 200],
  iconOpacity: [0, 100],
  iconGridGap: [8, 32],
  iconContainerWidth: [200, 1500],
  iconContainerHeight: [100, 1000],
  iconItemSize: [40, 80],
  iconLabelScale: [70, 160],
  iconLabelOpacity: [0, 100],
  desktopWidgetTimeOpacity: [20, 100],
  desktopWidgetWeatherOpacity: [20, 100],
  animationSpeed: [0.5, 2],
  toastDisplayTime: [500, 5000],
  fontweight: [100, 900],
  screenScale: [50, 200],
  settingsScale: [80, 130],
};

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const normalizeBoolean = (value) => {
  if (value === true || value === 'true') return { ok: true, value: 'true' };
  if (value === false || value === 'false') return { ok: true, value: 'false' };
  return { ok: false };
};

const normalizeNumber = (key, value) => {
  if ((typeof value !== 'number' && typeof value !== 'string') || value === '') {
    return { ok: false };
  }
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return { ok: false };

  const dynamicRange = key.startsWith('backgroundFilterAmount.')
    ? [0, 100]
    : (key.endsWith('Speed') ? [0.1, 10] : [-1_000_000, 1_000_000]);
  const [min, max] = NUMBER_RANGES[key] || dynamicRange;
  if (numeric < min || numeric > max) return { ok: false };
  return { ok: true, value: String(numeric) };
};

const normalizeJson = (key, value) => {
  let parsed = value;
  if (typeof value === 'string') {
    if (value.length > MAX_STRING_LENGTH) return { ok: false };
    try {
      parsed = JSON.parse(value);
    } catch {
      return { ok: false };
    }
  }

  const shape = JSON_SETTING_SHAPES[key];
  if (shape === 'array' && !Array.isArray(parsed)) return { ok: false };
  if (shape === 'object' && !isPlainObject(parsed)) return { ok: false };

  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(parsed);
    if (serialized.length > MAX_STRING_LENGTH) return { ok: false };
    return { ok: true, value: serialized };
  } catch {
    return { ok: false };
  }
};

const getSettingType = (key) => {
  if (JSON_SETTING_SHAPES[key]) return 'json';
  if (/^backgroundFilterAmount\.(grayscale|sepia|invert|saturate|contrast)$/.test(key)) {
    return 'number';
  }
  if (/^searchEngineLayout\.(web|images|translate)$/.test(key)) return 'string';
  if (/^anim[A-Z][A-Za-z]+Speed$/.test(key)) {
    const toggleKey = key.slice(0, -'Speed'.length);
    if (DEFAULT_SCHEMA.get(toggleKey) === 'boolean') return 'number';
  }
  return DEFAULT_SCHEMA.get(key) || EXTRA_SETTING_TYPES[key] || null;
};

export const isAllowedSettingKey = (key) => getSettingType(key) !== null;

export function normalizeSettingValue(key, value) {
  const type = getSettingType(key);
  if (!type) return { ok: false, reason: 'unknown_key' };
  if (type === 'boolean') return normalizeBoolean(value);
  if (type === 'number') return normalizeNumber(key, value);
  if (type === 'json') return normalizeJson(key, value);

  if (typeof value !== 'string' || value.length > MAX_STRING_LENGTH) {
    return { ok: false };
  }
  if (key === 'language' && !SUPPORTED_LANGUAGES.has(value)) {
    return { ok: false };
  }
  return { ok: true, value };
}

/**
 * 校验设置备份并将所有值规范化为 Storage 使用的字符串。
 * 旧版扁平备份仍可导入；带版本的新格式必须与当前版本完全匹配。
 */
export function normalizeSettingsBackup(payload) {
  if (!isPlainObject(payload)) {
    return { ok: false, reason: 'invalid_format' };
  }

  let settings = payload;
  let legacy = true;
  if (Object.hasOwn(payload, 'version') || Object.hasOwn(payload, 'settings')) {
    if (payload.version !== SETTINGS_BACKUP_VERSION) {
      return { ok: false, reason: 'unsupported_version' };
    }
    if (!isPlainObject(payload.settings)) {
      return { ok: false, reason: 'invalid_format' };
    }
    settings = payload.settings;
    legacy = false;
  }

  const entries = Object.entries(settings);
  if (entries.length === 0) {
    return { ok: false, reason: 'empty_settings' };
  }

  const normalized = {};
  const ignoredKeys = [];
  for (const [key, value] of entries) {
    const result = normalizeSettingValue(key, value);
    if (!result.ok) {
      if (legacy && result.reason === 'unknown_key') {
        ignoredKeys.push(key);
        continue;
      }
      return {
        ok: false,
        reason: result.reason || 'invalid_value',
        key,
      };
    }
    normalized[key] = result.value;
  }

  if (Object.keys(normalized).length === 0) {
    return { ok: false, reason: 'empty_settings' };
  }
  return { ok: true, settings: normalized, legacy, ignoredKeys };
}

export function createSettingsBackup(settings) {
  const filtered = {};
  Object.entries(settings).forEach(([key, value]) => {
    const result = normalizeSettingValue(key, value);
    if (result.ok) filtered[key] = result.value;
  });
  return { version: SETTINGS_BACKUP_VERSION, settings: filtered };
}
