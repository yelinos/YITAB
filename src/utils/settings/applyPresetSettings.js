import { upsertStyleTag } from './domUtils';
import { upgradePresetSearchCss } from './presetCss';
import { applyPresetUi } from './presetUi';

export function applyPresetSettings(root, storage) {
  const activeId = storage.get('stylePresetActive') || 'default';
  const presets = storage.getObject('stylePresets', []);
  applyPresetUi(root, activeId, presets);
  const css = upgradePresetSearchCss(storage.get('customcss'), activeId, presets);
  upsertStyleTag('customcss', css || '');
}
