/**
 * 屏幕缩放(`--screen-scale` CSS 变量)相关的度量与坐标换算。
 * search / icons / widgets 的布局代码统一从这里读取,不再各自维护副本。
 *
 * 坐标模型:DOM 上存在整页缩放时,屏幕坐标系与未缩放坐标系原点不同,
 * 所有换算以 `#center` 容器的中心为锚点。
 */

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

/**
 * 计算未缩放坐标系下的视口边界。
 * @param {object|null} metrics - `getCenterMetrics()` 结果;不传(undefined)时自动获取,
 *   显式传 null 仍返回 null,保留调用方"测量失败即放弃"的语义。
 */
export const getViewportBounds = (metrics) => {
  const resolved = metrics === undefined ? getCenterMetrics() : metrics;
  if (!resolved || typeof window === 'undefined') return null;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const minLeft = (0 - resolved.originScreen.x) / resolved.scale + resolved.originUnscaled.x;
  const minTop = (0 - resolved.originScreen.y) / resolved.scale + resolved.originUnscaled.y;
  const maxRight =
    (viewportWidth - resolved.originScreen.x) / resolved.scale + resolved.originUnscaled.x;
  const maxBottom =
    (viewportHeight - resolved.originScreen.y) / resolved.scale + resolved.originUnscaled.y;
  return { metrics: resolved, minLeft, minTop, maxRight, maxBottom };
};
