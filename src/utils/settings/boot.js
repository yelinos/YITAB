import { settingsStorage } from './settingsStorage';
import { setVarIfChanged } from './domUtils';
import { normalizeScaleSettings } from './normalize';

export function applyBootSettings() {
  if (typeof document === 'undefined') {
    return;
  }

  const storedTheme = settingsStorage.get('theme');
  const prefersDark = Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  const isDark = storedTheme === 'dark' || (storedTheme === 'auto' && prefersDark);

  const applyThemeClasses = (el) => {
    if (!el) return;
    el.classList.toggle('dark', isDark);
    el.classList.toggle('light', !isDark);
  };

  applyThemeClasses(document.documentElement);
  applyThemeClasses(document.body);

  if (document.body) {
    if (settingsStorage.get('animations') === 'false') {
      document.body.classList.add('no-animations');
    } else {
      document.body.classList.remove('no-animations');
    }
  }

  const { screenScale, settingsScale } = normalizeScaleSettings(settingsStorage);
  setVarIfChanged(document.documentElement, '--screen-scale', `${screenScale / 100}`);
  setVarIfChanged(document.documentElement, '--settings-scale', `${settingsScale / 100}`);
}
