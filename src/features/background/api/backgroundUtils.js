import { local as localStorage } from 'utils/storage';
import { resolveEffectiveTheme, resolveIsDarkTheme } from 'utils/settings/theme';

export { resolveEffectiveTheme, resolveIsDarkTheme };

export const FILTER_DEFAULTS = {
  grayscale: 0,
  sepia: 0,
  invert: 0,
  saturate: 100,
  contrast: 100,
};

export function resolveBrightnessValue() {
  const theme = resolveEffectiveTheme();
  const key = theme === 'dark' ? 'brightnessDark' : 'brightness';
  const stored = localStorage.get(key);
  if (stored != null) {
    return stored;
  }
  return localStorage.get('brightness') || '100';
}

export function parseFilterList(value) {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter(Boolean);
    }
  } catch { /* noop */ }
  return [];
}
