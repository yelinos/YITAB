export const FILTER_DEFAULTS = { grayscale: 0, sepia: 0, invert: 0, saturate: 100, contrast: 100 };

export function parseFilterList(value) {
  const parsed = (() => { try { return JSON.parse(value); } catch { return []; } })();
  return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
}

export function imageAppearance(read, dark) {
  const rawBrightness = read(dark ? 'brightnessDark' : 'brightness') ?? read('brightness') ?? '100';
  const brightness = Number(rawBrightness);
  const amount = Number.isFinite(brightness) ? Math.max(0, Math.min(100, brightness)) : 100;
  const blur = Number(read('blur') || 0);
  const parts = [];
  if (Number.isFinite(blur) && blur > 0) parts.push(`blur(${Math.min(100, blur)}px)`);
  const stored = read('backgroundFilters');
  const legacy = read('backgroundFilter');
  const filters = stored !== null ? parseFilterList(stored) : legacy ? [legacy] : [];
  for (const filter of new Set(filters)) {
    if (!Object.hasOwn(FILTER_DEFAULTS, filter)) continue;
    const raw = read(`backgroundFilterAmount.${filter}`) ??
      (stored === null ? read('backgroundFilterAmount') : null) ?? FILTER_DEFAULTS[filter];
    const value = Number(raw);
    if (Number.isFinite(value) && value !== FILTER_DEFAULTS[filter]) {
      parts.push(`${filter}(${Math.max(0, Math.min(100, value))}%)`);
    }
  }
  return { filter: parts.join(' ') || 'none', brightness: amount / 100 };
}
