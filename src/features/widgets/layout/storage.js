import { normalizeRect } from './geometry';

const LAYOUT_KEY = 'desktopWidgetsLayout';
const RATIO_KEY = 'desktopWidgetsLayoutRatio';

export const WIDGET_TYPES = ['time', 'weather'];

// Default position ratios: time at left-top, weather at right-top
const DEFAULT_RATIOS = {
  time: { x: 0, y: 0 },
  weather: { x: 1, y: 0 },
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

export const clearWidgetsLayout = () => {
  localStorage.removeItem(LAYOUT_KEY);
  localStorage.removeItem(RATIO_KEY);
};

