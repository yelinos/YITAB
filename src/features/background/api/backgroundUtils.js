import { local as localStorage } from 'utils/storage';

export const FILTER_DEFAULTS = {
  grayscale: 0,
  sepia: 0,
  invert: 0,
  saturate: 100,
  contrast: 100,
};

export function resolveEffectiveTheme() {
  const storedTheme = localStorage.get('theme');
  if (storedTheme === 'dark') {
    return 'dark';
  }
  if (storedTheme === 'light') {
    return 'light';
  }
  const prefersDark = Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  return prefersDark ? 'dark' : 'light';
}

export function resolveIsDarkTheme() {
  const storedTheme = localStorage.get('theme');
  if (storedTheme === 'dark') return true;
  if (storedTheme === 'light') return false;
  return Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
}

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
