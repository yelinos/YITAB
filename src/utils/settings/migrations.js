import { clampPercent } from './normalize';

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

export const runAllMigrations = (settingsStorage) => {
  migrateBrightnessDark(settingsStorage);
  migrateLegacyTabName(settingsStorage);
  migrateLegacyFontSettings(settingsStorage);
};
