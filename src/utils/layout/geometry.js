/**
 * 通用几何纯函数,供 search / icons / widgets 共用。
 * 所有函数不依赖 DOM,只做数值与矩形运算。
 */

export const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));

export const clampPercent = (value) => clampValue(Number(value), 0, 100);

export const normalizeRect = (rect) => {
  const left = Number(rect?.left);
  const top = Number(rect?.top);
  const width = Number(rect?.width);
  const height = Number(rect?.height);
  if (![left, top, width, height].every(Number.isFinite)) {
    return null;
  }
  if (width <= 0 || height <= 0) {
    return null;
  }
  return { left, top, width, height };
};

export const rectsIntersect = (a, b, margin = 0) => {
  if (!a || !b) return false;
  const m = Number.isFinite(margin) ? margin : 0;
  const ax1 = a.left;
  const ay1 = a.top;
  const ax2 = a.left + a.width;
  const ay2 = a.top + a.height;
  const bx1 = b.left - m;
  const by1 = b.top - m;
  const bx2 = b.left + b.width + m;
  const by2 = b.top + b.height + m;

  return ax1 < bx2 && ax2 > bx1 && ay1 < by2 && ay2 > by1;
};

export const clampRectToBounds = (rect, bounds) => {
  if (!rect || !bounds) return rect;
  const next = { ...rect };
  const maxLeft = bounds.maxRight - next.width;
  const maxTop = bounds.maxBottom - next.height;
  next.left = clampValue(next.left, bounds.minLeft, maxLeft);
  next.top = clampValue(next.top, bounds.minTop, maxTop);
  return next;
};

export const normalizeRatio = (ratio) => {
  const x = Number(ratio?.x);
  const y = Number(ratio?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return { x: clampValue(x, 0, 1), y: clampValue(y, 0, 1) };
};
