import { local as localStorage } from 'utils/storage';
import { resolveEffectiveTheme, resolveIsDarkTheme } from 'utils/settings/theme';

export { resolveIsDarkTheme };
export { FILTER_DEFAULTS, parseFilterList } from '../../../startup/appearance';

export function resolveBrightnessValue() {
  const theme = resolveEffectiveTheme();
  const key = theme === 'dark' ? 'brightnessDark' : 'brightness';
  const stored = localStorage.get(key);
  if (stored != null) {
    return stored;
  }
  return localStorage.get('brightness') || '100';
}
