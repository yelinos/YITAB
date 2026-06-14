export const clampScale = (value, min, max, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, numeric));
};

export const clampPercent = (value, fallback) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  return Math.max(0, Math.min(100, numeric));
};

export const parseBool = (raw, fallback = true) => {
  if (raw === null || raw === undefined) return fallback;
  return String(raw) === 'true';
};

export const parseNumber = (raw, fallback, min = -Infinity, max = Infinity) => {
  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
};

export const normalizeScaleSettings = (settingsStorage) => {
  const SCREEN_SCALE_MIN = 50;
  const SCREEN_SCALE_MAX = 200;
  const SETTINGS_SCALE_MIN = 80;
  const SETTINGS_SCALE_MAX = 130;

  const rawScreenScale = settingsStorage.get('screenScale');
  const rawSettingsScale = settingsStorage.get('settingsScale');
  const screenScale = clampScale(rawScreenScale ?? 100, SCREEN_SCALE_MIN, SCREEN_SCALE_MAX, 100);
  const settingsScale = clampScale(
    rawSettingsScale ?? 100,
    SETTINGS_SCALE_MIN,
    SETTINGS_SCALE_MAX,
    100,
  );

  if (String(screenScale) !== rawScreenScale) {
    settingsStorage.set('screenScale', String(screenScale));
  }
  if (String(settingsScale) !== rawSettingsScale) {
    settingsStorage.set('settingsScale', String(settingsScale));
  }

  return { screenScale, settingsScale };
};
