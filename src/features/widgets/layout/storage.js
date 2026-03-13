import { normalizeRect } from './geometry';

const LAYOUT_KEY = 'desktopWidgetsLayout';
const RATIO_KEY = 'desktopWidgetsLayoutRatio';
const PRESET_KEY = 'desktopWidgetsPreset';

export const WIDGET_TYPES = ['time', 'weather'];
export const WIDGET_PRESET_SHAPES = ['square', 'rectangle'];
export const WIDGET_PRESET_SIZES = ['xs', 's', 'm', 'l', 'xl'];
export const TIME_WIDGET_VARIANTS = ['card', 'clock'];

// Default position ratios: time at left-top, weather at right-top
const DEFAULT_RATIOS = {
  time: { x: 0, y: 0 },
  weather: { x: 1, y: 0 },
};

const DEFAULT_PRESETS = {
  time: { shape: 'rectangle', size: 'm', variant: 'card' },
  weather: { shape: 'rectangle', size: 'm' },
};

const TIME_CLOCK_SIZES = {
  xs: { width: 112, height: 112 },
  s: { width: 144, height: 144 },
  m: { width: 192, height: 192 },
  l: { width: 256, height: 256 },
  xl: { width: 332, height: 332 },
};

const PRESET_SIZES = {
  time: {
    square: {
      xs: { width: 104, height: 104 },
      s: { width: 128, height: 128 },
      m: { width: 176, height: 176 },
      l: { width: 252, height: 252 },
      xl: { width: 340, height: 340 },
    },
    rectangle: {
      xs: { width: 144, height: 76 },
      s: { width: 164, height: 84 },
      m: { width: 228, height: 106 },
      l: { width: 328, height: 144 },
      xl: { width: 472, height: 204 },
    },
  },
  weather: {
    square: {
      xs: { width: 112, height: 112 },
      s: { width: 136, height: 136 },
      m: { width: 192, height: 192 },
      l: { width: 272, height: 272 },
      xl: { width: 364, height: 364 },
    },
    rectangle: {
      xs: { width: 158, height: 84 },
      s: { width: 182, height: 96 },
      m: { width: 256, height: 124 },
      l: { width: 356, height: 164 },
      xl: { width: 508, height: 220 },
    },
  },
};

const safeParse = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

const normalizeRatio = (ratio) => {
  const x = Number(ratio?.x);
  const y = Number(ratio?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
};

export const resolveWidgetEnabled = (type) => {
  const key = type === 'time' ? 'desktopWidgetTime' : 'desktopWidgetWeather';
  return localStorage.getItem(key) === 'true';
};

export const resolveWidgetsEditing = () => localStorage.getItem('desktopWidgetsEditing') === 'true';

export const readWidgetOpacity = (type) => {
  const key = type === 'time' ? 'desktopWidgetTimeOpacity' : 'desktopWidgetWeatherOpacity';
  const raw = Number(localStorage.getItem(key));
  if (!Number.isFinite(raw)) {
    return 100;
  }
  return Math.max(0, Math.min(100, raw));
};

const normalizeWidgetPreset = (type, preset) => {
  if (!WIDGET_TYPES.includes(type)) return null;
  if (preset === 'square') return { shape: 'square', size: 'm', variant: 'card' };
  if (preset === 'rectangle') return { shape: 'rectangle', size: 'm', variant: 'card' };
  if (preset === 'small') return { shape: 'square', size: 's', variant: 'card' };
  if (preset === 'medium') return { shape: 'rectangle', size: 'm', variant: 'card' };
  if (preset === 'large') return { shape: 'rectangle', size: 'xl', variant: 'card' };

  const shape = WIDGET_PRESET_SHAPES.includes(preset?.shape) ? preset.shape : DEFAULT_PRESETS[type].shape;
  const size = WIDGET_PRESET_SIZES.includes(preset?.size) ? preset.size : DEFAULT_PRESETS[type].size;
  if (type === 'time') {
    const variant = TIME_WIDGET_VARIANTS.includes(preset?.variant) ? preset.variant : DEFAULT_PRESETS.time.variant;
    return { shape, size, variant };
  }
  return { shape, size };
};

export const readWidgetsLayout = () => {
  const raw = localStorage.getItem(LAYOUT_KEY);
  const parsed = safeParse(raw, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const next = {};
  for (const type of WIDGET_TYPES) {
    const rect = normalizeRect(parsed[type]);
    if (rect) {
      next[type] = rect;
    }
  }
  return next;
};

export const writeWidgetsLayout = (layout) => {
  const safe = {};
  for (const type of WIDGET_TYPES) {
    const rect = normalizeRect(layout?.[type]);
    if (rect) {
      safe[type] = rect;
    }
  }
  localStorage.setItem(LAYOUT_KEY, JSON.stringify(safe));
  return safe;
};

// Read position ratios from storage
export const readWidgetsRatios = () => {
  const raw = localStorage.getItem(RATIO_KEY);
  const parsed = safeParse(raw, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  const next = {};
  for (const type of WIDGET_TYPES) {
    const ratio = normalizeRatio(parsed[type]);
    if (ratio) {
      next[type] = ratio;
    }
  }
  return next;
};

// Write position ratios to storage
export const writeWidgetsRatios = (ratios) => {
  const safe = {};
  for (const type of WIDGET_TYPES) {
    const ratio = normalizeRatio(ratios?.[type]);
    if (ratio) {
      safe[type] = ratio;
    }
  }
  localStorage.setItem(RATIO_KEY, JSON.stringify(safe));
  return safe;
};

// Get default ratio for a widget type
export const getDefaultRatio = (type) => DEFAULT_RATIOS[type] || { x: 0.5, y: 0.5 };

// Calculate ratio from position and bounds
export const positionToRatio = (left, top, width, height, bounds) => {
  const rangeLeft = bounds.maxRight - bounds.minLeft - width;
  const rangeTop = bounds.maxBottom - bounds.minTop - height;
  const x = rangeLeft > 0 ? (left - bounds.minLeft) / rangeLeft : 0;
  const y = rangeTop > 0 ? (top - bounds.minTop) / rangeTop : 0;
  return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
};

// Calculate position from ratio and bounds
export const ratioToPosition = (ratio, width, height, bounds) => {
  const rangeLeft = bounds.maxRight - bounds.minLeft - width;
  const rangeTop = bounds.maxBottom - bounds.minTop - height;
  const left = bounds.minLeft + rangeLeft * ratio.x;
  const top = bounds.minTop + rangeTop * ratio.y;
  return { left, top };
};

export const updateWidgetLayoutRect = (type, rect) => {
  if (!WIDGET_TYPES.includes(type)) {
    return readWidgetsLayout();
  }
  const layout = readWidgetsLayout();
  const normalized = normalizeRect(rect);
  if (normalized) {
    layout[type] = normalized;
  }
  return writeWidgetsLayout(layout);
};

export const clearWidgetLayoutRect = (type) => {
  if (!WIDGET_TYPES.includes(type)) {
    return readWidgetsLayout();
  }
  const layout = readWidgetsLayout();
  delete layout[type];
  return writeWidgetsLayout(layout);
};

export const readWidgetPresets = () => {
  const raw = localStorage.getItem(PRESET_KEY);
  const parsed = safeParse(raw, {});
  const next = {};
  for (const type of WIDGET_TYPES) {
    next[type] = normalizeWidgetPreset(type, parsed?.[type]);
  }
  return next;
};

export const readWidgetPreset = (type) => {
  return readWidgetPresets()[type] || DEFAULT_PRESETS[type] || { shape: 'rectangle', size: 'm', variant: 'card' };
};

export const writeWidgetPreset = (type, preset) => {
  if (!WIDGET_TYPES.includes(type)) {
    return readWidgetPresets();
  }
  const next = readWidgetPresets();
  next[type] = normalizeWidgetPreset(type, { ...next[type], ...preset });
  localStorage.setItem(PRESET_KEY, JSON.stringify(next));
  return next;
};

export const getWidgetPresetSize = (type, preset) => {
  const safeType = WIDGET_TYPES.includes(type) ? type : 'time';
  const safePreset = normalizeWidgetPreset(safeType, preset);
  if (safeType === 'time' && safePreset.variant === 'clock') {
    return TIME_CLOCK_SIZES[safePreset.size]
      || TIME_CLOCK_SIZES.m;
  }
  return PRESET_SIZES[safeType]?.[safePreset.shape]?.[safePreset.size]
    || PRESET_SIZES[safeType]?.rectangle?.m
    || { width: 320, height: 180 };
};

export const clearWidgetsLayout = () => {
  localStorage.removeItem(LAYOUT_KEY);
  localStorage.removeItem(RATIO_KEY);
};
