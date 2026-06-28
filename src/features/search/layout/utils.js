import searchEngines from '../search_engines.json';
import {
  SEARCH_LENGTH_MAX_FALLBACK,
  SEARCH_LENGTH_MIN,
  SEARCH_SIZE_DEFAULT,
  SEARCH_SIZE_MAX,
  SEARCH_SIZE_MIN,
  SEARCH_POSITION_STORAGE_KEY,
} from '../constants';
import { local as localStorage } from 'utils/storage';

export { SEARCH_LENGTH_MAX_FALLBACK, SEARCH_LENGTH_MIN, SEARCH_SIZE_DEFAULT, SEARCH_SIZE_MAX, SEARCH_SIZE_MIN };

export const getEnginesForMode = (mode) =>
  searchEngines.filter((engine) => {
    if (!engine.types) {
      return true;
    }
    return engine.types.includes(mode);
  });

export const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

export const readScreenScale = () => {
  if (typeof window === 'undefined') {
    return 1;
  }

  const raw = getComputedStyle(document.documentElement).getPropertyValue('--screen-scale');
  const scale = Number(raw);
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
};

export const getMaxSearchLength = (searchScale = 1) => {
  if (typeof window === 'undefined') {
    return SEARCH_LENGTH_MAX_FALLBACK;
  }

  const viewportWidth =
    window.innerWidth || document.documentElement?.clientWidth || SEARCH_LENGTH_MAX_FALLBACK;
  const safeScale = Number.isFinite(searchScale) && searchScale > 0 ? searchScale : 1;

  return Math.max(SEARCH_LENGTH_MIN, Math.floor(viewportWidth / safeScale));
};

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
    const data = localStorage.getObject(SEARCH_POSITION_STORAGE_KEY, null);
    return normalizeRatio(data);
  } catch {
    return null;
  }
};
