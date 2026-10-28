import searchEngines from '../search_engines.json';
import variables from 'config/variables';
import {
  SEARCH_LENGTH_MAX_FALLBACK,
  SEARCH_LENGTH_MIN,
  SEARCH_SIZE_DEFAULT,
  SEARCH_SIZE_MAX,
  SEARCH_SIZE_MIN,
  SEARCH_POSITION_STORAGE_KEY,
} from '../constants';
import { local as localStorage } from 'utils/storage';
import { clampValue, normalizeRatio } from 'utils/layout/geometry';
import { readScreenScale } from 'utils/layout/screenMetrics';

export { SEARCH_LENGTH_MAX_FALLBACK, SEARCH_LENGTH_MIN, SEARCH_SIZE_DEFAULT, SEARCH_SIZE_MAX, SEARCH_SIZE_MIN };
export { clampValue, normalizeRatio, readScreenScale };

export const getEnginesForMode = (mode) =>
  searchEngines.filter((engine) => {
    if (!engine.types) {
      return true;
    }
    return engine.types.includes(mode);
  }).map((engine) => engine.id === 'default'
    ? { ...engine, name: variables.getMessage('widgets.search_type.browser_default') || engine.name }
    : engine);

export const getMaxSearchLength = (searchScale = 1) => {
  if (typeof window === 'undefined') {
    return SEARCH_LENGTH_MAX_FALLBACK;
  }

  const viewportWidth =
    window.innerWidth || document.documentElement?.clientWidth || SEARCH_LENGTH_MAX_FALLBACK;
  const safeScale = (Number.isFinite(searchScale) && searchScale > 0 ? searchScale : 1) * readScreenScale();

  return Math.max(1, Math.floor(viewportWidth / safeScale));
};

export const readStoredRatio = () => {
  try {
    const data = localStorage.getObject(SEARCH_POSITION_STORAGE_KEY, null);
    return normalizeRatio(data);
  } catch {
    return null;
  }
};
