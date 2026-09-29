import { settingsStorage } from './settingsStorage';
import { setVarIfChanged } from './domUtils';
import { normalizeScaleSettings } from './normalize';
import { applyThemeClasses } from './theme';

export function applyBootSettings() {
  if (typeof document === 'undefined') {
    return;
  }

  applyThemeClasses(settingsStorage);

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
