import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';

import {
  DEFAULT_POSITION_RATIO,
  ICON_CONTAINER_SCREEN_GUTTER_X,
  ICON_CONTAINER_SCREEN_GUTTER_Y,
  ICON_POSITION_EDIT_KEY,
  ICON_POSITION_STORAGE_KEY,
} from '../layout/constants';
import { getViewportBounds, readScreenScale } from '../layout/metrics';
import {
  clampValue,
  normalizeOrDefaultRatio,
  normalizeRatio,
  readStoredRatio,
  resolveContainerHeight,
  resolveContainerWidth,
  resolveGridGap,
  resolveIconItemSize,
  resolveIconLabelColor,
  resolveIconLabelOpacity,
  resolveIconLabelScale,
  resolveIconLabelVisible,
  resolveIconOpenInNewTab,
} from '../layout/storage';
import useIconsLayoutInteraction from './useIconsLayoutInteraction';

const useIconsLayout = () => {
  const [containerWidth, setContainerWidth] = useState(resolveContainerWidth);
  const [containerHeight, setContainerHeight] = useState(resolveContainerHeight);
  const [iconItemSize, setIconItemSize] = useState(resolveIconItemSize);
  const [gridGap, setGridGap] = useState(resolveGridGap);
  const [showIconLabels, setShowIconLabels] = useState(resolveIconLabelVisible);
  const [iconLabelScale, setIconLabelScale] = useState(() => resolveIconLabelScale() / 100);
  const [iconLabelOpacity, setIconLabelOpacity] = useState(() => resolveIconLabelOpacity() / 100);
  const [iconLabelColor, setIconLabelColor] = useState(resolveIconLabelColor);
  const [openIconsInNewTab, setOpenIconsInNewTab] = useState(resolveIconOpenInNewTab);
  const [isPositionEditing, setIsPositionEditing] = useState(
    localStorage.get(ICON_POSITION_EDIT_KEY) === 'true',
  );
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [isPositionReady, setIsPositionReady] = useState(false);

  const positionRef = useRef(position);
  const positionRatioRef = useRef(readStoredRatio() || DEFAULT_POSITION_RATIO);
  const iconsContainerRef = useRef(null);
  const initRetryRef = useRef(null);

  useEffect(() => () => {
    if (initRetryRef.current != null) {
      cancelAnimationFrame(initRetryRef.current);
      initRetryRef.current = null;
    }
  }, []);

  const updatePosition = useCallback((next) => {
    positionRef.current = next;
    setPosition(next);
  }, []);

  const getActualDimensions = useCallback(
    (nextWidth, nextHeight) => {
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const scale = readScreenScale();
      const baseWidth = Number.isFinite(nextWidth) ? nextWidth : containerWidth;
      const baseHeight = Number.isFinite(nextHeight) ? nextHeight : containerHeight;
      const maxWidth = (screenWidth - ICON_CONTAINER_SCREEN_GUTTER_X) / scale;
      const maxHeight = (screenHeight - ICON_CONTAINER_SCREEN_GUTTER_Y) / scale;
      const actualWidth = Math.min(baseWidth, maxWidth);
      const actualHeight = Math.min(baseHeight, maxHeight);
      return { width: actualWidth, height: actualHeight };
    },
    [containerHeight, containerWidth],
  );

  const getPositionBounds = useCallback(
    (nextWidth, nextHeight) => {
      const viewportBounds = getViewportBounds();
      if (!viewportBounds) return null;
      const { width, height } = getActualDimensions(nextWidth, nextHeight);
      const maxLeftRaw = viewportBounds.maxRight - width;
      const maxTopRaw = viewportBounds.maxBottom - height;
      const maxLeft = Math.max(viewportBounds.minLeft, maxLeftRaw);
      const maxTop = Math.max(viewportBounds.minTop, maxTopRaw);
      return {
        metrics: viewportBounds.metrics,
        width,
        height,
        minLeft: viewportBounds.minLeft,
        minTop: viewportBounds.minTop,
        maxLeft,
        maxTop,
      };
    },
    [getActualDimensions],
  );

  const persistRatio = useCallback((ratio) => {
    const normalized = normalizeOrDefaultRatio(ratio);
    positionRatioRef.current = normalized;
    localStorage.setObject(ICON_POSITION_STORAGE_KEY, normalized);
  }, []);

  const persistDimensions = useCallback(
    (nextWidth, nextHeight) => {
      const width = Number.isFinite(nextWidth) ? nextWidth : containerWidth;
      const height = Number.isFinite(nextHeight) ? nextHeight : containerHeight;
      localStorage.set('iconContainerWidth', String(width));
      localStorage.set('iconContainerHeight', String(height));
    },
    [containerHeight, containerWidth],
  );

  const persistPositionRatio = useCallback(
    (nextWidth, nextHeight) => {
      const bounds = getPositionBounds(nextWidth, nextHeight);
      if (!bounds) return;
      const rangeLeft = bounds.maxLeft - bounds.minLeft;
      const rangeTop = bounds.maxTop - bounds.minTop;
      const newRatioX = rangeLeft > 0
        ? (positionRef.current.left - bounds.minLeft) / rangeLeft
        : 0.5;
      const newRatioY = rangeTop > 0
        ? (positionRef.current.top - bounds.minTop) / rangeTop
        : 0.5;
      persistRatio({ x: newRatioX, y: newRatioY });
    },
    [getPositionBounds, persistRatio],
  );

  const {
    confirmPosition,
    handleEditPointerDown,
    handleEditPointerMove,
    handleEditPointerUp,
    isDragging,
    isResizing,
  } = useIconsLayoutInteraction({
    containerHeight,
    containerWidth,
    getActualDimensions,
    getPositionBounds,
    iconsContainerRef,
    isPositionEditing,
    persistDimensions,
    persistPositionRatio,
    positionRef,
    setContainerHeight,
    setContainerWidth,
    setIsPositionEditing,
    updatePosition,
  });

  const applyPositionFromRatio = useCallback(
    (retryCount = 0) => {
      if (isResizing) return;
      const bounds = getPositionBounds();
      if (!bounds) {
        if (retryCount < 20) {
          initRetryRef.current = requestAnimationFrame(() => {
            applyPositionFromRatio(retryCount + 1);
          });
        }
        return;
      }
      if (retryCount < 3) {
        initRetryRef.current = requestAnimationFrame(() => {
          applyPositionFromRatio(retryCount + 1);
        });
        return;
      }
      const ratio = normalizeRatio(positionRatioRef.current) || DEFAULT_POSITION_RATIO;
      const rangeLeft = bounds.maxLeft - bounds.minLeft;
      const rangeTop = bounds.maxTop - bounds.minTop;
      let left = Math.round(bounds.minLeft + rangeLeft * ratio.x);
      let top = Math.round(bounds.minTop + rangeTop * ratio.y);
      left = clampValue(left, bounds.minLeft, bounds.maxLeft);
      top = clampValue(top, bounds.minTop, bounds.maxTop);
      updatePosition({ left, top });
      setIsPositionReady(true);
    },
    [getPositionBounds, isResizing, updatePosition],
  );

  useLayoutEffect(() => {
    if (isResizing) return undefined;
    applyPositionFromRatio();
    return () => {
      if (initRetryRef.current) {
        cancelAnimationFrame(initRetryRef.current);
      }
    };
  }, [applyPositionFromRatio, containerHeight, containerWidth, isPositionEditing, isResizing]);

  useEffect(() => {
    const handleResize = () => applyPositionFromRatio();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [applyPositionFromRatio]);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'icons' || category === 'iconStyle' || category === 'widgets') {
        startTransition(() => {
          setContainerWidth(resolveContainerWidth());
          setContainerHeight(resolveContainerHeight());
          setIconItemSize(resolveIconItemSize());
          setGridGap(resolveGridGap());
          setShowIconLabels(resolveIconLabelVisible());
          setIconLabelScale(resolveIconLabelScale() / 100);
          setIconLabelOpacity(resolveIconLabelOpacity() / 100);
          setIconLabelColor(resolveIconLabelColor());
          setOpenIconsInNewTab(resolveIconOpenInNewTab());
        });
        requestAnimationFrame(() => applyPositionFromRatio());
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [applyPositionFromRatio]);

  useEffect(() => {
    const handlePositionEdit = () => {
      setIsPositionEditing(localStorage.get(ICON_POSITION_EDIT_KEY) === 'true');
    };

    EventBus.on('icon-position-edit', handlePositionEdit);
    return () => EventBus.off('icon-position-edit', handlePositionEdit);
  }, []);

  const { width: actualWidth, height: actualHeight } = getActualDimensions();
  return {
    actualHeight,
    actualWidth,
    confirmPosition,
    containerHeight,
    containerWidth,
    gridGap,
    handleEditPointerDown,
    handleEditPointerMove,
    handleEditPointerUp,
    iconItemSize,
    iconLabelColor,
    iconLabelOpacity,
    iconLabelScale,
    iconsContainerRef,
    isDragging,
    isPositionEditing,
    isPositionReady,
    isResizing,
    openIconsInNewTab,
    position,
    showIconLabels,
  };
};

export { useIconsLayout as default, useIconsLayout };
