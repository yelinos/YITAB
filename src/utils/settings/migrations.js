import { clampPercent } from './normalize';
import { removeRetiredAnimationSettings } from './retiredAnimationSettings';

const DEFAULT_DARK_BRIGHTNESS = 70;

export const migrateBrightnessDark = (settingsStorage) => {
  const rawDarkBrightness = settingsStorage.get('brightnessDark');
  if (rawDarkBrightness == null) {
    settingsStorage.set('brightnessDark', String(DEFAULT_DARK_BRIGHTNESS));
    return;
  }

  // Migration: previous versions auto-derived dark brightness as `brightness - 10`.
  // If the stored dark value still matches that legacy default, update it to the new 70% baseline.
  const baseBrightness = clampPercent(settingsStorage.get('brightness') ?? 90, 90);
  const legacyDefaultDark = clampPercent(baseBrightness - 10, 80);
  const currentDark = clampPercent(rawDarkBrightness, DEFAULT_DARK_BRIGHTNESS);
  if (currentDark === legacyDefaultDark) {
    settingsStorage.set('brightnessDark', String(DEFAULT_DARK_BRIGHTNESS));
  }
};

export const migrateLegacyTabName = (settingsStorage) => {
  if (settingsStorage.get('tabName')) {
    settingsStorage.remove('tabName');
  }
};

export const migrateLegacyFontSettings = (settingsStorage) => {
  const legacyFont = settingsStorage.get('font');
  if (!settingsStorage.get('fontEnglish') && legacyFont) {
    settingsStorage.set('fontEnglish', legacyFont);
  }
  if (!settingsStorage.get('fontChinese')) {
    settingsStorage.set('fontChinese', 'system');
  }
  if (legacyFont) {
    settingsStorage.remove('font');
  }
  if (settingsStorage.get('fontGoogle')) {
    settingsStorage.remove('fontGoogle');
  }
  const legacyStyle = settingsStorage.get('fontstyle');
  if (legacyStyle) {
    settingsStorage.set('fontItalic', String(legacyStyle === 'italic' || legacyStyle === 'oblique'));
    settingsStorage.remove('fontstyle');
  }
};

const BACKGROUND_COLOUR_MODES = ['custom', 'random_colour', 'random_gradient'];

/**
 * 旧版背景设置迁移:
 * - `random_colour` / `random_gradient` 曾是独立背景类型,现并入 `colour` + `backgroundColourMode`;
 * - `api` / `photo_pack` 类型已随 Marketplace 移除,统一回落到 `custom`;
 * - `backgroundType === 'colour'` 时 colourMode 必须在白名单内。
 * 此前 backgroundLoader.js 与 BackgroundOptions.jsx 各持有一份且规则有分叉,现统一至此单点维护。
 */
export const migrateLegacyBackgroundSettings = (settingsStorage) => {
  const storedType = settingsStorage.get('backgroundType');

  if (storedType === 'random_colour' || storedType === 'random_gradient') {
    settingsStorage.set('backgroundType', 'colour');
    settingsStorage.set('backgroundColourMode', storedType);
  } else if (!storedType || storedType === 'api' || storedType === 'photo_pack') {
    settingsStorage.set('backgroundType', 'custom');
  }

  if (
    settingsStorage.get('backgroundType') === 'colour' &&
    !BACKGROUND_COLOUR_MODES.includes(settingsStorage.get('backgroundColourMode'))
  ) {
    settingsStorage.set('backgroundColourMode', 'custom');
  }
};

export const runAllMigrations = (settingsStorage) => {
  removeRetiredAnimationSettings(settingsStorage);
  migrateBrightnessDark(settingsStorage);
  migrateLegacyTabName(settingsStorage);
  migrateLegacyFontSettings(settingsStorage);
  migrateLegacyBackgroundSettings(settingsStorage);
};
