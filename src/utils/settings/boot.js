import { settingsStorage } from './settingsStorage';
import { setVarIfChanged } from './domUtils';
import { normalizeScaleSettings } from './normalize';
import { applyThemeClasses } from './theme';
import { applyPresetSettings } from './applyPresetSettings';

export function applyBootSettings() {
  if (typeof document === 'undefined') {
    return;
  }

  applyThemeClasses(settingsStorage);
  applyPresetSettings(document.documentElement, settingsStorage);

  const { screenScale, settingsScale } = normalizeScaleSettings(settingsStorage);
  setVarIfChanged(document.documentElement, '--screen-scale', `${screenScale / 100}`);
  setVarIfChanged(document.documentElement, '--settings-scale', `${settingsScale / 100}`);
}
