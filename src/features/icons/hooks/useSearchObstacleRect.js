import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import EventBus from 'utils/eventbus';
import { SEARCH_COMPONENTS_SELECTOR } from 'config/domContracts';
import { local as localStorage } from 'utils/storage';

import { getCenterMetrics, screenRectToUnscaledRect } from '../layout/metrics';

const rectEqual = (a, b) => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
};

const shouldMeasureOnRefresh = (category) => category === 'search' || category === 'widgets';

const useSearchObstacleRect = () => {
  const [revision, setRevision] = useState(0);
  const [rect, setRect] = useState(null);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (shouldMeasureOnRefresh(category)) {
        setRevision((prev) => prev + 1);
      }
    };
    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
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
        requestAnimationFrame(tick);
      }
    };

    tick();
    return () => {
      cancelled = true;
    };
  }, [measureSearchRect, revision]);

  return rect;
};

export { useSearchObstacleRect as default, useSearchObstacleRect };
