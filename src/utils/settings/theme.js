/**
 * 主题解析的唯一实现:读取 `theme` 设置并折算 dark/light。
 * 之前 boot.js / appliers.js / backgroundUtils.js 各持有一份判定逻辑,现统一至此。
 */
import { settingsStorage } from './settingsStorage';

export const resolveIsDarkTheme = (storage = settingsStorage) => {
  const storedTheme = storage.get('theme');
  if (storedTheme === 'dark') return true;
  if (storedTheme === 'light') return false;
  return Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
};

export const resolveEffectiveTheme = (storage = settingsStorage) =>
  resolveIsDarkTheme(storage) ? 'dark' : 'light';

export const applyThemeClasses = (storage = settingsStorage) => {
  if (typeof document === 'undefined') {
    return;
  }

  const isDark = resolveIsDarkTheme(storage);
  const apply = (el) => {
    if (!el) return;
    el.classList.toggle('dark', isDark);
    el.classList.toggle('light', !isDark);
  };

  apply(document.documentElement);
  apply(document.body);

  const colorScheme = document.querySelector('meta[name="color-scheme"]');
  const effectiveTheme = isDark ? 'dark' : 'light';
  if (colorScheme && colorScheme.content !== effectiveTheme) {
    colorScheme.content = effectiveTheme;
  }
};
