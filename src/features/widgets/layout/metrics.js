import { clampValue } from './geometry';

export const readScreenScale = () => {
  if (typeof window === 'undefined') {
    return 1;
  }
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--screen-scale');
  const scale = Number(raw);
  return Number.isFinite(scale) && scale > 0 ? scale : 1;
};

export const getCenterMetrics = () => {
  if (typeof document === 'undefined') {
    return null;
  }
  const center = document.getElementById('center');
  if (!center) {
    return null;
  }

  const scale = readScreenScale();
  const rect = center.getBoundingClientRect();
  const unscaledWidth = rect.width / scale;
  const unscaledHeight = rect.height / scale;
  return {
    scale,
    originUnscaled: { x: unscaledWidth / 2, y: unscaledHeight / 2 },
    originScreen: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
    width: unscaledWidth,
    height: unscaledHeight,
  };
};

export const toUnscaledPoint = (screenX, screenY, metrics) => ({
  x: (screenX - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x,
  y: (screenY - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y,
});

export const screenRectToUnscaledRect = (rect, metrics) => {
  if (!rect || !metrics) return null;
  const left = (rect.left - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x;
  const top = (rect.top - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y;
  const width = rect.width / metrics.scale;
  const height = rect.height / metrics.scale;
  return { left, top, width, height };
};

export const getViewportBounds = (metrics) => {
  if (!metrics || typeof window === 'undefined') return null;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const minLeft = (0 - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x;
  const minTop = (0 - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y;
  const maxRight = (viewportWidth - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x;
  const maxBottom = (viewportHeight - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y;
  return { metrics, minLeft, minTop, maxRight, maxBottom };
};

export const clampSizeToViewport = (size, viewportSize, { min = 0, max = Infinity } = {}) => {
  const safeMin = Number.isFinite(min) ? min : 0;
  const safeMaxRaw = Number.isFinite(max) ? max : Infinity;
  const safeMax = Number.isFinite(viewportSize) ? Math.min(viewportSize, safeMaxRaw) : safeMaxRaw;
  return clampValue(size, safeMin, safeMax);
};

