// 只桥接预设的合法设计参数，不修改保存的 CSS，也不加载设置页的大块主题资源。
const COLOR_KEYS = {
  accent: '--ui-accent', panelBg: '--ui-panel', cardBg: '--ui-card',
  divider: '--ui-border', textColor: '--ui-text', mutedColor: '--ui-muted',
};

export const PRESET_UI_PROPERTIES = [
  ...Object.values(COLOR_KEYS), '--ui-field', '--ui-hover', '--ui-accent-ink',
  '--ui-control-radius', '--ui-field-radius', '--ui-card-radius', '--ui-panel-radius',
  '--ui-shadow', '--ui-panel-shadow',
];

const validHex = (value) => typeof value === 'string' && /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value);

const accentInk = (hex) => {
  const full = hex.length === 4 ? hex.slice(1).split('').map((n) => n + n).join('') : hex.slice(1);
  const channels = [0, 2, 4].map((offset) => {
    const n = parseInt(full.slice(offset, offset + 2), 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  return luminance > 0.179 ? '#101719' : '#ffffff';
};

export const getPresetUiVariables = (activeId, presets) => {
  if (!activeId || activeId === 'default' || activeId === 'endfield' || !Array.isArray(presets)) return {};
  const tokens = presets.find((preset) => preset?.id === activeId)?.tokens;
  if (!tokens || typeof tokens !== 'object') return {};
  const result = {};
  for (const [key, property] of Object.entries(COLOR_KEYS)) {
    if (validHex(tokens[key])) result[property] = tokens[key];
  }
  if (validHex(tokens.cardBg)) result['--ui-field'] = tokens.cardBg;
  if (validHex(tokens.accent)) {
    result['--ui-hover'] = `color-mix(in srgb, ${tokens.accent} 14%, var(--ui-field))`;
    result['--ui-accent-ink'] = accentInk(tokens.accent);
  }
  if (tokens.radius !== null && tokens.radius !== '' && Number.isFinite(Number(tokens.radius))) {
    const radius = `${Math.min(28, Math.max(8, Number(tokens.radius)))}px`;
    for (const kind of ['control', 'field', 'card', 'panel']) result[`--ui-${kind}-radius`] = radius;
  }
  if (tokens.shadow !== null && tokens.shadow !== '' && Number.isFinite(Number(tokens.shadow))) {
    const shadow = Math.min(100, Math.max(0, Number(tokens.shadow)));
    result['--ui-shadow'] = `0 4px ${12 + shadow / 2}px rgba(0, 0, 0, ${shadow / 500})`;
    result['--ui-panel-shadow'] = `0 12px ${24 + shadow / 2}px rgba(0, 0, 0, ${shadow / 400})`;
  }
  return result;
};

export const applyPresetUi = (root, activeId, presets) => {
  const id = activeId || 'default';
  if (root.dataset.uiPreset !== id) root.dataset.uiPreset = id;
  const variables = getPresetUiVariables(id, presets);
  for (const property of PRESET_UI_PROPERTIES) {
    const value = variables[property];
    const previous = root.style.getPropertyValue(property);
    if (value && previous !== value) root.style.setProperty(property, value);
    else if (!value && previous) root.style.removeProperty(property);
  }
};
