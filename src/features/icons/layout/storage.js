import {
  DEFAULT_POSITION_RATIO,
  ICON_CONTAINER_MAX_HEIGHT,
  ICON_CONTAINER_MAX_WIDTH,
  ICON_CONTAINER_MIN_HEIGHT,
  ICON_CONTAINER_MIN_WIDTH,
  ICON_POSITION_STORAGE_KEY,
} from './constants';

export const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

export const normalizeRatio = (ratio) => {
  const x = Number(ratio?.x);
  const y = Number(ratio?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return { x: clampValue(x, 0, 1), y: clampValue(y, 0, 1) };
};

export const readStoredRatio = () => {
  try {
    const raw = localStorage.getItem(ICON_POSITION_STORAGE_KEY);
    if (!raw) return null;
    return normalizeRatio(JSON.parse(raw));
  } catch {
    return null;
  }
};

const readStoredNumber = (key) => {
  const stored = Number(localStorage.getItem(key));
  return Number.isFinite(stored) ? stored : null;
};

export const resolveContainerWidth = () => {
  const stored = readStoredNumber('iconContainerWidth');
  if (!stored || stored <= 0) return 700;
  return Math.max(ICON_CONTAINER_MIN_WIDTH, Math.min(ICON_CONTAINER_MAX_WIDTH, stored));
};

export const resolveContainerHeight = () => {
  const stored = readStoredNumber('iconContainerHeight');
  if (!stored || stored <= 0) return 200;
  return Math.max(ICON_CONTAINER_MIN_HEIGHT, Math.min(ICON_CONTAINER_MAX_HEIGHT, stored));
};

export const resolveIconItemSize = () => {
  const stored = readStoredNumber('iconItemSize');
  if (!stored || stored <= 0) return 56;
  return Math.max(40, Math.min(80, stored));
};

export const resolveGridGap = () => {
  const stored = readStoredNumber('iconGridGap');
  if (!stored || stored <= 0) return 16;
  return Math.max(8, Math.min(32, stored));
};

export const resolveIconOpenInNewTab = () =>
  localStorage.getItem('iconOpenInNewTab') === 'true';

export const resolveIconLabelVisible = () =>
  localStorage.getItem('iconLabelVisible') !== 'false';

export const resolveIconLabelScale = () => {
  const stored = readStoredNumber('iconLabelScale');
  if (stored == null || stored <= 0) return 100;
  return clampValue(stored, 70, 160);
};

export const resolveIconLabelOpacity = () => {
  const stored = readStoredNumber('iconLabelOpacity');
  if (stored == null) return 100;
  return clampValue(stored, 0, 100);
};

export const resolveIconLabelColorCustom = () =>
  localStorage.getItem('iconLabelColorCustom') === 'true';

export const resolveIconLabelColor = () => {
  if (!resolveIconLabelColorCustom()) {
    return null;
  }
  const stored = localStorage.getItem('iconLabelColor');
  if (!stored) return null;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(stored)) {
    return stored;
  }
  return null;
};

export const normalizeOrDefaultRatio = (ratio) =>
  normalizeRatio(ratio) || DEFAULT_POSITION_RATIO;
