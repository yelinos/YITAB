import { normalizeRect } from './geometry';

const LAYOUT_KEY = 'desktopWidgetsLayout';

export const WIDGET_TYPES = ['time', 'weather'];

const safeParse = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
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
};

