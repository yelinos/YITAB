import { local as localStorage } from 'utils/storage';
/**
 * Generates the filter style string for backgrounds (legacy)
 * @returns {string} The filter CSS string
 */
const FILTER_DEFAULTS = {
  grayscale: 0,
  sepia: 0,
  invert: 0,
  saturate: 100,
  contrast: 100,
};

const resolveEffectiveTheme = () => {
  const storedTheme = localStorage.get('theme');
  if (storedTheme === 'dark') {
    return 'dark';
  }
  if (storedTheme === 'light') {
    return 'light';
  }
  const prefersDark = Boolean(
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );
  return prefersDark ? 'dark' : 'light';
};

const resolveBrightnessValue = () => {
  const theme = resolveEffectiveTheme();
  const key = theme === 'dark' ? 'brightnessDark' : 'brightness';
  const stored = localStorage.get(key);
  if (stored != null) {
    return stored;
  }
  return localStorage.get('brightness') || '100';
};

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
  const blur = Number(localStorage.get('blur') || '0');
  const storedFilters = localStorage.get('backgroundFilters');
  const legacyFilter = localStorage.get('backgroundFilter');
  const legacyAmount = localStorage.get('backgroundFilterAmount') || '100';

  const filters =
    storedFilters !== null
      ? parseFilterList(storedFilters)
      : legacyFilter && legacyFilter !== 'none'
        ? [legacyFilter]
        : [];
  const useLegacyAmount = storedFilters === null;
  const seen = new Set();

  const parts = [];
  if (Number.isFinite(blur) && blur > 0) {
    parts.push(`blur(${blur}px)`);
  }

  filters.forEach((filter) => {
    if (!filter || filter === 'none' || seen.has(filter)) {
      return;
    }
    seen.add(filter);
    const amount = resolveFilterAmount(filter, useLegacyAmount ? legacyAmount : null);
    if (!Number.isFinite(amount)) {
      return;
    }

    const defaultAmount = FILTER_DEFAULTS[filter];
    if (typeof defaultAmount === 'number' && defaultAmount === amount) {
      return;
    }

    parts.push(`${filter}(${amount}%)`);
  });

  return parts.length ? parts.join(' ') : 'none';
}

/**
 * Generates styles for the background brightness overlay.
 * Uses background-color for brightness (black overlay for darkening).
 * @returns {Object} Style object with backgroundColor
 */
export function getBackgroundOverlayStyle() {
  const brightness = resolveBrightnessValue();

  // Calculate brightness overlay (black overlay for darkening)
  // brightness 100% = no overlay (opacity 0)
  // brightness 0% = full black overlay (opacity 1)
  const brightnessValue = Math.max(0, Math.min(100, parseInt(brightness, 10) || 100));
  const overlayOpacity = (100 - brightnessValue) / 100;

  return {
    backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})`,
  };
}

function parseFilterList(value) {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter(Boolean);
    }
  } catch {}
  return [];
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
