import { useCallback, useEffect, useState } from 'react';
import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';

const DEFAULT_STYLE = {
  opacity: 70,
  radius: 100,
  blur: 40,
  preset: 'default',
  accent: '#0A59F7',
};

const readNumber = (key, fallback) => {
  const raw = localStorage.get(key);
  if (raw === null || raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
};

const resolveSearchStyleFromStorage = () => ({
  opacity: readNumber('searchOpacity', DEFAULT_STYLE.opacity),
  radius: readNumber('searchRadius', DEFAULT_STYLE.radius),
  blur: readNumber('searchBlur', DEFAULT_STYLE.blur),
  preset: localStorage.get('searchStylePreset') || DEFAULT_STYLE.preset,
  accent: localStorage.get('searchAccentColor') || DEFAULT_STYLE.accent,
});

const clampPercent = (value) => Math.max(0, Math.min(100, value));

export default function useSearchStyle() {
  const [style, setStyle] = useState(() => {
    const next = resolveSearchStyleFromStorage();
    return {
      ...DEFAULT_STYLE,
      ...next,
      opacity: clampPercent(next.opacity),
      radius: clampPercent(next.radius),
      blur: clampPercent(next.blur),
    };
  });

  const syncFromStorage = useCallback(() => {
    const next = resolveSearchStyleFromStorage();
    setStyle({
      ...DEFAULT_STYLE,
      ...next,
      opacity: clampPercent(next.opacity),
      radius: clampPercent(next.radius),
      blur: clampPercent(next.blur),
    });
  }, []);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'searchStyle') {
        syncFromStorage();
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [syncFromStorage]);

  const presetClass = `searchPreset-${style.preset || DEFAULT_STYLE.preset}`;

  return { style, presetClass, syncFromStorage };
}
