import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { REFRESH_CATEGORY } from 'config/events';
import { useSettingsSync } from 'hooks/useSettingsSync';
import { SEARCH_COMPONENTS_SELECTOR } from 'config/domContracts';
import { local as localStorage } from 'utils/storage';

import { getCenterMetrics, screenRectToUnscaledRect } from 'utils/layout/screenMetrics';

const rectEqual = (a, b) => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
};

const useSearchObstacleRect = () => {
  const [revision, setRevision] = useState(0);
  const [rect, setRect] = useState(null);

  useSettingsSync([REFRESH_CATEGORY.SEARCH, REFRESH_CATEGORY.WIDGETS, REFRESH_CATEGORY.SCALE], () => {
    setRevision((prev) => prev + 1);
  });

  useEffect(() => {
    const handleResize = () => setRevision((prev) => prev + 1);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const measureSearchRect = useCallback(() => {
    if (localStorage.get('searchBar') === 'false') {
      return null;
    }
    const el = document.querySelector(SEARCH_COMPONENTS_SELECTOR);
    if (!el) return null;
    const metrics = getCenterMetrics();
    if (!metrics) return null;
    const rectRaw = screenRectToUnscaledRect(el.getBoundingClientRect(), metrics);
    if (!rectRaw) return null;
    const left = Number(rectRaw.left);
    const top = Number(rectRaw.top);
    const width = Number(rectRaw.width);
    const height = Number(rectRaw.height);
    if (![left, top, width, height].every(Number.isFinite)) {
      return null;
    }
    if (width <= 0 || height <= 0) {
      return null;
    }
    return {
      left: Math.round(left),
      top: Math.round(top),
      width: Math.round(width),
      height: Math.round(height),
    };
  }, []);

  useLayoutEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let frames = 0;
    let stableFrames = 0;
    const maxFrames = 18;
    const requiredStableFrames = 3;
    let lastMeasured = null;

    const tick = () => {
      if (cancelled) return;
      frames += 1;

      const next = measureSearchRect();
      const isStable = rectEqual(lastMeasured, next);
      lastMeasured = next;
      stableFrames = isStable ? stableFrames + 1 : 0;

      setRect((previous) => (rectEqual(previous, next) ? previous : next));

      if (frames < maxFrames && stableFrames < requiredStableFrames) {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();
    return () => {
      cancelled = true;
      // 仅靠 cancelled 标记不够:已排队的 rAF 在卸载后仍会执行一次,
      // 需要显式取消,StrictMode 双挂载下避免残留回调
      cancelAnimationFrame(rafId);
    };
  }, [measureSearchRect, revision]);

  return rect;
};

export { useSearchObstacleRect as default, useSearchObstacleRect };
