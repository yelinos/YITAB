import { local as localStorage } from 'utils/storage';
import {
  FILTER_DEFAULTS,
  parseFilterList,
  resolveBrightnessValue,
  resolveIsDarkTheme,
} from './backgroundUtils';
import { imageAppearance } from '../../../startup/appearance';

export function getBackgroundFilterStyle() {
  const blur = localStorage.get('blur') || '0';
  const brightness = resolveBrightnessValue();
  const storedFilters = localStorage.get('backgroundFilters');
  const legacyFilter = localStorage.get('backgroundFilter');
  const legacyAmount = localStorage.get('backgroundFilterAmount') || '100';

  let filterString = `blur(${blur}px) brightness(${brightness}%)`;

  const filters =
    storedFilters !== null
      ? parseFilterList(storedFilters)
      : legacyFilter && legacyFilter !== 'none'
        ? [legacyFilter]
        : [];
  const useLegacyAmount = storedFilters === null;
  const seen = new Set();

  filters.forEach((filter) => {
    if (!filter || filter === 'none' || seen.has(filter)) {
      return;
    }
    seen.add(filter);
    const amount = resolveFilterAmount(filter, useLegacyAmount ? legacyAmount : null);
    if (!Number.isFinite(amount)) {
      return;
    }
    filterString += ` ${filter}(${amount}%)`;
  });

  return filterString;
}

/**
 * Generates the filter string for image backgrounds.
 * Uses `filter` on the background element itself (cheaper than full-screen `backdrop-filter`).
 * Brightness is handled by `getBackgroundOverlayStyle()` to preserve existing behavior.
 * @returns {string} The filter CSS string (or `none`)
 */
export function getBackgroundImageFilterStyle() {
  return imageAppearance((key) => localStorage.get(key), resolveIsDarkTheme()).filter;
}

/**
 * Generates styles for the background brightness overlay.
 * Uses background-color for brightness (black overlay for darkening).
 * @returns {Object} Style object with backgroundColor
 */
export function getBackgroundOverlayStyle() {
  const { brightness } = imageAppearance((key) => localStorage.get(key), resolveIsDarkTheme());
  return {
    backgroundColor: `rgba(0, 0, 0, ${1 - brightness})`,
  };
}

function resolveFilterAmount(filter, legacyAmount) {
  const stored = localStorage.get(`backgroundFilterAmount.${filter}`);
  if (stored != null) {
    const parsed = Number(stored);
    return Number.isFinite(parsed) ? parsed : (FILTER_DEFAULTS[filter] ?? 100);
  }
  if (legacyAmount != null) {
    const parsed = Number(legacyAmount);
    return Number.isFinite(parsed) ? parsed : (FILTER_DEFAULTS[filter] ?? 100);
  }
  return FILTER_DEFAULTS[filter] ?? 100;
}
