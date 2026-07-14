import { memo, startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdCheck, MdDragIndicator } from 'react-icons/md';

import EventBus from 'utils/eventbus';
import variables from 'config/variables';
import { DESKTOP_WIDGETS_LAYOUT_EVENT, SEARCH_COMPONENTS_SELECTOR } from 'config/domContracts';
import { local as localStorage } from 'utils/storage';

import DesktopWidgetFrame from './components/DesktopWidgetFrame';
import TimeWidget from './components/TimeWidget';
import WeatherWidget from './components/WeatherWidget';
import { clampRectToBounds, clampValue, rectsIntersect } from './layout/geometry';
import { getCenterMetrics, getViewportBounds, screenRectToUnscaledRect } from './layout/metrics';
import {
  getWidgetPresetSize,
  WIDGET_TYPES,
  readWidgetPreset,
  readWidgetOpacity,
  getDefaultRatio,
  positionToRatio,
  ratioToPosition,
  readWidgetsLayout,
  readWidgetsRatios,
  resolveWidgetEnabled,
  resolveWidgetsEditing,
  writeWidgetsLayout,
  writeWidgetsRatios,
} from './layout/storage';

import './widgets.scss';

const DEFAULT_MARGIN = 18;

const resolveEnabledMap = () => ({
  time: resolveWidgetEnabled('time'),
  weather: resolveWidgetEnabled('weather'),
});

const readSearchRect = (metrics) => {
  if (!metrics) return null;
  if (localStorage.get('searchBar') === 'false') {
    return null;
  }
  const el = document.querySelector(SEARCH_COMPONENTS_SELECTOR);
  if (!el) return null;
  return screenRectToUnscaledRect(el.getBoundingClientRect(), metrics);
};

const resolveCandidateOutside = (rect, searchRect, bounds) => {
  if (!searchRect || !bounds) return rect;

  const margin = 12;
  const candidates = [
    { left: searchRect.left - rect.width - margin, top: rect.top },
    { left: searchRect.left + searchRect.width + margin, top: rect.top },
    { left: rect.left, top: searchRect.top - rect.height - margin },
    { left: rect.left, top: searchRect.top + searchRect.height + margin },
  ];

  const clampedCandidates = candidates
    .map((pos) => clampRectToBounds({ ...rect, ...pos }, bounds))
    .filter((candidate) => !rectsIntersect(candidate, searchRect, 8));

  if (!clampedCandidates.length) {
    return rect;
  }

  let best = clampedCandidates[0];
  let bestScore = Math.abs(best.left - rect.left) + Math.abs(best.top - rect.top);
  for (let i = 1; i < clampedCandidates.length; i++) {
    const candidate = clampedCandidates[i];
    const score = Math.abs(candidate.left - rect.left) + Math.abs(candidate.top - rect.top);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
};

const buildDefaultRect = (type, bounds) => {
  const viewportWidth = bounds.maxRight - bounds.minLeft;
  const viewportHeight = bounds.maxBottom - bounds.minTop;
  const maxWidth = Math.max(1, viewportWidth - DEFAULT_MARGIN * 2);
  const maxHeight = Math.max(1, viewportHeight - DEFAULT_MARGIN * 2);
  const minWidth = Math.min(MIN_WIDTH, maxWidth);
  const minHeight = Math.min(MIN_HEIGHT, maxHeight);
  const presetSize = getWidgetPresetSize(type, readWidgetPreset(type));

  const width = clampValue(presetSize.width, minWidth, maxWidth);
  const height = clampValue(presetSize.height, minHeight, maxHeight);

  const top = bounds.minTop + DEFAULT_MARGIN;
  if (type === 'weather') {
    return {
      left: bounds.maxRight - width - DEFAULT_MARGIN,
      top,
      width,
      height,
    };
  }
  return {
    left: bounds.minLeft + DEFAULT_MARGIN,
    top,
    width,
    height,
  };
};

const MIN_WIDTH = 104;
const MIN_HEIGHT = 76;

const DesktopWidgets = memo(function DesktopWidgets() {
  const [enabled, setEnabled] = useState(resolveEnabledMap);
  const [editing, setEditing] = useState(() => resolveWidgetsEditing());
  const [layout, setLayout] = useState(() => readWidgetsLayout());

  const layoutRef = useRef(layout);
  useEffect(() => {
    layoutRef.current = layout;
  }, [layout]);

  const emitLayout = useCallback((next) => {
    EventBus.emitBuffered(DESKTOP_WIDGETS_LAYOUT_EVENT, next);
  }, []);

  const ensureLayout = useCallback(() => {
    const metrics = getCenterMetrics();
    if (!metrics) return;
    const bounds = getViewportBounds(metrics);
    if (!bounds) return;
    const viewportWidth = bounds.maxRight - bounds.minLeft;
    const viewportHeight = bounds.maxBottom - bounds.minTop;
    const maxWidth = Math.max(1, viewportWidth);
    const maxHeight = Math.max(1, viewportHeight);
    const minWidth = Math.min(MIN_WIDTH, maxWidth);
    const minHeight = Math.min(MIN_HEIGHT, maxHeight);

    const searchRect = readSearchRect(bounds.metrics);
    const storedLayout = readWidgetsLayout();
    const storedRatios = readWidgetsRatios();
    const next = {};
    const nextRatios = { ...storedRatios };

    const isEnabled = resolveEnabledMap();
    for (const type of WIDGET_TYPES) {
      if (!isEnabled[type]) {
        continue;
      }

      // Get size from stored layout or use defaults
      let width, height;
      if (storedLayout[type]) {
        width = clampValue(storedLayout[type].width, minWidth, maxWidth);
        height = clampValue(storedLayout[type].height, minHeight, maxHeight);
      } else {
        const defaultRect = buildDefaultRect(type, bounds);
        width = defaultRect.width;
        height = defaultRect.height;
      }

      // Get ratio from stored ratios or use defaults
      const ratio = storedRatios[type] || getDefaultRatio(type);
      nextRatios[type] = ratio;

      // Calculate position from ratio
      const { left, top } = ratioToPosition(ratio, width, height, bounds);

      let rect = { left, top, width, height };
      rect = clampRectToBounds(rect, bounds);

      if (searchRect && rectsIntersect(rect, searchRect, 8)) {
        rect = resolveCandidateOutside(rect, searchRect, bounds);
      }
      next[type] = rect;
    }

    writeWidgetsLayout(next);
    writeWidgetsRatios(nextRatios);

    startTransition(() => {
      setEnabled(isEnabled);
      setEditing(resolveWidgetsEditing());
      setLayout(next);
    });
    emitLayout(next);
  }, [emitLayout]);

  useEffect(() => {
    ensureLayout();
  }, [ensureLayout]);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'widgets' || category === 'search') {
        requestAnimationFrame(() => ensureLayout());
      }
    };
    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [ensureLayout]);

  useEffect(() => {
    const handleResize = () => ensureLayout();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [ensureLayout]);

  const getSearchRectForInteraction = useCallback((metrics) => readSearchRect(metrics), []);

  const handleRectChangeFactory = useCallback((type) => (nextRect, { commit } = {}) => {
    setLayout((prev) => {
      const next = { ...prev, [type]: nextRect };
      layoutRef.current = next;
      emitLayout(next);
      if (commit) {
        // Save both layout and ratio on commit
        const metrics = getCenterMetrics();
        const bounds = metrics ? getViewportBounds(metrics) : null;
        if (bounds) {
          const ratio = positionToRatio(nextRect.left, nextRect.top, nextRect.width, nextRect.height, bounds);
          const storedRatios = readWidgetsRatios();
          storedRatios[type] = ratio;
          writeWidgetsRatios(storedRatios);
        }
        writeWidgetsLayout(next);
        EventBus.emitBuffered('refresh', 'widgets');
      }
      return next;
    });
  }, [emitLayout]);

  const stopEditing = useCallback(() => {
    localStorage.set('desktopWidgetsEditing', 'false');
    setEditing(false);
    EventBus.emitBuffered('refresh', 'widgets');
  }, []);

  useEffect(() => {
    if (!editing) {
      return;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        stopEditing();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editing, stopEditing]);

  const shouldRender = enabled.time || enabled.weather;
  if (!shouldRender) {
    return null;
  }

  const toolbar = editing
    ? createPortal(
      <div className="desktop-widgets-edit-overlay">
        <div className="desktop-widgets-edit-info">
          <MdDragIndicator />
          <span>{variables.getMessage('widgets.desktop.widget_edit_move')}</span>
        </div>
        <button type="button" className="desktop-widgets-edit-done" onClick={stopEditing}>
          <MdCheck />
          <span>{variables.getMessage('widgets.desktop.widget_edit_done')}</span>
        </button>
      </div>,
      document.body,
    )
    : null;

  const timePreset = readWidgetPreset('time');
  const weatherPreset = readWidgetPreset('weather');
  const timeOpacity = readWidgetOpacity('time') / 100;
  const weatherOpacity = readWidgetOpacity('weather') / 100;

  return (
    <>
      {toolbar}
      {enabled.time && layout.time ? (
        <DesktopWidgetFrame
          rect={layout.time}
          widgetType="time"
          widgetShape={timePreset.shape}
          widgetSize={timePreset.size}
          widgetVariant={timePreset.variant || 'card'}
          widgetOpacity={timeOpacity}
          editing={editing}
          zIndex={20}
          getSearchRect={getSearchRectForInteraction}
          onRectChange={handleRectChangeFactory('time')}
        >
          <TimeWidget preset={timePreset} />
        </DesktopWidgetFrame>
      ) : null}
      {enabled.weather && layout.weather ? (
        <DesktopWidgetFrame
          rect={layout.weather}
          widgetType="weather"
          widgetShape={weatherPreset.shape}
          widgetSize={weatherPreset.size}
          widgetVariant="card"
          widgetOpacity={weatherOpacity}
          editing={editing}
          zIndex={21}
          getSearchRect={getSearchRectForInteraction}
          onRectChange={handleRectChangeFactory('weather')}
        >
          <WeatherWidget />
        </DesktopWidgetFrame>
      ) : null}
    </>
  );
});

DesktopWidgets.displayName = 'DesktopWidgets';

export { DesktopWidgets as default, DesktopWidgets };
