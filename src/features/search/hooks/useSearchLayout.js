import { startTransition, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import EventBus from 'utils/eventbus';

import {
  DEFAULT_POSITION_RATIO,
  SEARCH_ENGINE_LAYOUT_KEY,
  SEARCH_HEIGHT_DEFAULT,
  SEARCH_HEIGHT_MAX,
  SEARCH_HEIGHT_MIN,
  SEARCH_LENGTH_DEFAULT,
  SEARCH_LENGTH_MIN,
  SEARCH_POSITION_EDIT_KEY,
  SEARCH_POSITION_STORAGE_KEY,
  SEARCH_SIZE_DEFAULT,
  SEARCH_SIZE_MAX,
  SEARCH_SIZE_MIN,
} from '../constants';
import {
  clampValue,
  getMaxSearchLength,
  normalizeRatio,
  readScreenScale,
  readStoredRatio,
} from '../layout/utils';

const resolveSearchEngineLayout = (mode = 'web') => {
  const modeValue = localStorage.getItem(`${SEARCH_ENGINE_LAYOUT_KEY}.${mode}`);
  if (modeValue === 'horizontal' || modeValue === 'vertical') {
    return modeValue;
  }
  return localStorage.getItem(SEARCH_ENGINE_LAYOUT_KEY) === 'horizontal' ? 'horizontal' : 'vertical';
};

const resolveSearchSize = () => {
  const storedValue = Number(localStorage.getItem('searchSize'));
  if (!Number.isFinite(storedValue) || storedValue <= 0) {
    return SEARCH_SIZE_DEFAULT;
  }
  return clampValue(storedValue, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX);
};

const resolveSearchHeight = () => {
  const storedValue = Number(localStorage.getItem('searchHeight'));
  if (!Number.isFinite(storedValue) || storedValue <= 0) {
    return SEARCH_HEIGHT_DEFAULT;
  }
  return clampValue(storedValue, SEARCH_HEIGHT_MIN, SEARCH_HEIGHT_MAX);
};

const resolveSearchLength = () => {
  const storedValue = Number(localStorage.getItem('searchLength'));

  const storedSize = Number(localStorage.getItem('searchSize'));
  const safeSize = Number.isFinite(storedSize) && storedSize > 0 ? storedSize : SEARCH_SIZE_DEFAULT;
  const scale = clampValue(safeSize, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX) / 100;
  const maxLength = getMaxSearchLength(scale);
  const defaultLength = Math.min(SEARCH_LENGTH_DEFAULT, maxLength);

  if (!Number.isFinite(storedValue) || storedValue <= 0) {
    return defaultLength;
  }

  return clampValue(storedValue, SEARCH_LENGTH_MIN, maxLength);
};

const resolveMultilineEnabled = () => localStorage.getItem('searchMultiline') !== 'false';

export default function useSearchLayout({ searchMode }) {
  const [searchSize, setSearchSize] = useState(() => resolveSearchSize());
  const [searchHeight, setSearchHeight] = useState(() => resolveSearchHeight());
  const [searchLength, setSearchLength] = useState(() => resolveSearchLength());
  const [multilineEnabled, setMultilineEnabled] = useState(() => resolveMultilineEnabled());
  const [searchEngineLayout, setSearchEngineLayout] = useState(() =>
    resolveSearchEngineLayout('web'),
  );

  const [sizeDropdownOpen, setSizeDropdownOpen] = useState(false);
  const sizeDropdownRef = useRef(null);

  const [isPositionEditing, setIsPositionEditing] = useState(
    localStorage.getItem(SEARCH_POSITION_EDIT_KEY) === 'true',
  );
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [isPositionReady, setIsPositionReady] = useState(false);

  const positionRef = useRef(position);
  const positionRatioRef = useRef(readStoredRatio() || DEFAULT_POSITION_RATIO);
  const dragStateRef = useRef(null);
  const searchMainRef = useRef(null);
  const initRetryRef = useRef(null);
  const refreshTimerRef = useRef(null);

  const searchScale =
    clampValue(Number(searchSize) || SEARCH_SIZE_DEFAULT, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX) / 100;
  const searchLengthMax = getMaxSearchLength(searchScale);

  const updatePosition = useCallback((next) => {
    positionRef.current = next;
    setPosition(next);
  }, []);

  const getCenterMetrics = useCallback(() => {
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
  }, []);

  const toUnscaledPoint = useCallback((screenX, screenY, metrics) => ({
    x: (screenX - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x,
    y: (screenY - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y,
  }), []);

  const getSearchSizeMetrics = useCallback(
    (metrics) => {
      const rect = searchMainRef.current?.getBoundingClientRect();
      if (!rect) {
        return null;
      }

      const totalScale = metrics.scale * searchScale;
      const baseWidth = rect.width / totalScale;
      const baseHeight = rect.height / totalScale;
      return {
        width: baseWidth * searchScale,
        height: baseHeight * searchScale,
        rect,
      };
    },
    [searchScale],
  );

  const getPositionBounds = useCallback(() => {
    const metrics = getCenterMetrics();
    if (!metrics) {
      return null;
    }
    const size = getSearchSizeMetrics(metrics);
    if (!size) {
      return null;
    }

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const minLeft = (0 - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x;
    const minTop = (0 - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y;
    const maxLeftRaw =
      (viewportWidth - metrics.originScreen.x) / metrics.scale +
      metrics.originUnscaled.x -
      size.width;
    const maxTopRaw =
      (viewportHeight - metrics.originScreen.y) / metrics.scale +
      metrics.originUnscaled.y -
      size.height;
    const maxLeft = Math.max(minLeft, maxLeftRaw);
    const maxTop = Math.max(minTop, maxTopRaw);
    return { metrics, size, minLeft, minTop, maxLeft, maxTop };
  }, [getCenterMetrics, getSearchSizeMetrics]);

  const persistRatio = useCallback((ratio) => {
    const normalized = normalizeRatio(ratio) || DEFAULT_POSITION_RATIO;
    positionRatioRef.current = normalized;
    localStorage.setItem(SEARCH_POSITION_STORAGE_KEY, JSON.stringify(normalized));
  }, []);

  const applyPositionFromRatio = useCallback(
    (retryCount = 0) => {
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
    [getPositionBounds, updatePosition],
  );

  useEffect(() => {
    if (localStorage.getItem('searchPosition')) {
      localStorage.removeItem('searchPosition');
    }
  }, []);

  useEffect(() => {
    setSearchEngineLayout(resolveSearchEngineLayout(searchMode));
  }, [searchMode]);

  useLayoutEffect(() => {
    applyPositionFromRatio();
    return () => {
      if (initRetryRef.current) {
        cancelAnimationFrame(initRetryRef.current);
      }
    };
  }, [applyPositionFromRatio, searchSize, searchEngineLayout, isPositionEditing]);

  useEffect(() => {
    const handleResize = () => applyPositionFromRatio();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [applyPositionFromRatio]);

  useEffect(() => {
    if (searchLength <= searchLengthMax) {
      return;
    }

    localStorage.setItem('searchLength', String(searchLengthMax));
    setSearchLength(searchLengthMax);
    requestAnimationFrame(() => applyPositionFromRatio());
  }, [applyPositionFromRatio, searchLength, searchLengthMax]);

  const endPositionEditing = useCallback(() => {
    const bounds = getPositionBounds();
    if (bounds) {
      const rangeLeft = bounds.maxLeft - bounds.minLeft;
      const rangeTop = bounds.maxTop - bounds.minTop;
      persistRatio({
        x: rangeLeft ? (positionRef.current.left - bounds.minLeft) / rangeLeft : 0,
        y: rangeTop ? (positionRef.current.top - bounds.minTop) / rangeTop : 0,
      });
    }

    localStorage.setItem(SEARCH_POSITION_EDIT_KEY, 'false');
    setIsPositionEditing(false);
    setIsDragging(false);
    dragStateRef.current = null;
    EventBus.emitBuffered('refresh', 'search');
  }, [getPositionBounds, persistRatio]);

  const handlePointerMove = useCallback(
    (event) => {
      const dragState = dragStateRef.current;
      if (!dragState) {
        return;
      }
      const { metrics, offset } = dragState;
      const pointer = toUnscaledPoint(event.clientX, event.clientY, metrics);
      let left = pointer.x - offset.x;
      let top = pointer.y - offset.y;
      left = clampValue(left, dragState.minLeft, dragState.maxLeft);
      top = clampValue(top, dragState.minTop, dragState.maxTop);
      updatePosition({ left, top });
    },
    [toUnscaledPoint, updatePosition],
  );

  const handlePointerUp = useCallback(() => {
    const dragState = dragStateRef.current;
    if (!dragState) {
      return;
    }

    const rangeLeft = dragState.maxLeft - dragState.minLeft;
    const rangeTop = dragState.maxTop - dragState.minTop;
    persistRatio({
      x: rangeLeft ? (positionRef.current.left - dragState.minLeft) / rangeLeft : 0,
      y: rangeTop ? (positionRef.current.top - dragState.minTop) / rangeTop : 0,
    });

    dragStateRef.current = null;
    setIsDragging(false);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
  }, [handlePointerMove, persistRatio]);

  const handlePointerDown = useCallback(
    (event) => {
      if (!isPositionEditing) {
        return;
      }
      if (event.button && event.button !== 0) {
        return;
      }
      if (event.target.closest('.searchPositionToolbar')) {
        return;
      }

      const bounds = getPositionBounds();
      if (!bounds) {
        return;
      }

      const pointer = toUnscaledPoint(event.clientX, event.clientY, bounds.metrics);
      const rectTopLeft = toUnscaledPoint(bounds.size.rect.left, bounds.size.rect.top, bounds.metrics);
      const offset = {
        x: pointer.x - rectTopLeft.x,
        y: pointer.y - rectTopLeft.y,
      };

      dragStateRef.current = {
        metrics: bounds.metrics,
        minLeft: bounds.minLeft,
        minTop: bounds.minTop,
        maxLeft: bounds.maxLeft,
        maxTop: bounds.maxTop,
        offset,
      };
      setIsDragging(true);
      event.preventDefault();
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    },
    [getPositionBounds, handlePointerMove, handlePointerUp, isPositionEditing, toUnscaledPoint],
  );

  const handleResizeWheel = useCallback(
    (event) => {
      if (!isPositionEditing) {
        return;
      }

      event.preventDefault();
      const direction = event.deltaY < 0 ? 1 : -1;
      const step = event.shiftKey ? 10 : 5;
      const nextValue = Number(searchSize) + direction * step;

      const bounds = getPositionBounds();
      if (bounds) {
        const rangeLeft = bounds.maxLeft - bounds.minLeft;
        const rangeTop = bounds.maxTop - bounds.minTop;
        persistRatio({
          x: rangeLeft ? (positionRef.current.left - bounds.minLeft) / rangeLeft : 0,
          y: rangeTop ? (positionRef.current.top - bounds.minTop) / rangeTop : 0,
        });
      }

      const clamped = clampValue(nextValue, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX);
      localStorage.setItem('searchSize', String(clamped));
      setSearchSize(clamped);
    },
    [getPositionBounds, isPositionEditing, persistRatio, searchSize],
  );

  useEffect(() => {
    if (!isPositionEditing) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') {
        endPositionEditing();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [endPositionEditing, isPositionEditing]);

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (sizeDropdownRef.current && !sizeDropdownRef.current.contains(event.target)) {
        setSizeDropdownOpen(false);
      }
    };
    if (sizeDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [sizeDropdownOpen]);

  const handleSizeChange = useCallback(
    (type, value) => {
      const numValue = Number(value);
      if (type === 'size') {
        const clamped = clampValue(numValue, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX);
        localStorage.setItem('searchSize', String(clamped));
        setSearchSize(clamped);
      } else if (type === 'height') {
        const clamped = clampValue(numValue, SEARCH_HEIGHT_MIN, SEARCH_HEIGHT_MAX);
        localStorage.setItem('searchHeight', String(clamped));
        setSearchHeight(clamped);
      } else if (type === 'length') {
        const clamped = clampValue(numValue, SEARCH_LENGTH_MIN, getMaxSearchLength(searchScale));
        localStorage.setItem('searchLength', String(clamped));
        setSearchLength(clamped);
      }
      EventBus.emitBuffered('refresh', 'search');
    },
    [searchScale],
  );

  const resetSizeToDefault = useCallback(() => {
    localStorage.setItem('searchSize', String(SEARCH_SIZE_DEFAULT));
    localStorage.setItem('searchHeight', String(SEARCH_HEIGHT_DEFAULT));
    localStorage.setItem('searchLength', String(SEARCH_LENGTH_DEFAULT));
    setSearchSize(SEARCH_SIZE_DEFAULT);
    setSearchHeight(SEARCH_HEIGHT_DEFAULT);
    setSearchLength(SEARCH_LENGTH_DEFAULT);
    EventBus.emitBuffered('refresh', 'search');
  }, []);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'search') {
        startTransition(() => {
          setSearchSize(resolveSearchSize());
          setSearchHeight(resolveSearchHeight());
          setSearchLength(resolveSearchLength());
          setSearchEngineLayout(resolveSearchEngineLayout(searchMode));
          setMultilineEnabled(resolveMultilineEnabled());
          setIsPositionEditing(localStorage.getItem(SEARCH_POSITION_EDIT_KEY) === 'true');
        });
        positionRatioRef.current = readStoredRatio() || DEFAULT_POSITION_RATIO;
        const isInteracting = document.documentElement?.getAttribute('data-settings-interacting') === 'true';
        if (refreshTimerRef.current) {
          clearTimeout(refreshTimerRef.current);
          refreshTimerRef.current = null;
        }
        if (isInteracting) {
          refreshTimerRef.current = setTimeout(() => {
            refreshTimerRef.current = null;
            requestAnimationFrame(() => applyPositionFromRatio());
          }, 140);
        } else {
          requestAnimationFrame(() => applyPositionFromRatio());
        }
        return;
      }

      if (category === 'scale') {
        requestAnimationFrame(() => applyPositionFromRatio());
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => {
      EventBus.off('refresh', handleRefresh);
      if (refreshTimerRef.current) {
        clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
    };
  }, [applyPositionFromRatio, searchMode]);

  return {
    searchSize,
    searchHeight,
    searchLength,
    searchScale,
    searchLengthMax,
    multilineEnabled,
    searchEngineLayout,
    sizeDropdownOpen,
    setSizeDropdownOpen,
    sizeDropdownRef,
    handleSizeChange,
    resetSizeToDefault,
    isPositionEditing,
    isDragging,
    position,
    isPositionReady,
    searchMainRef,
    handlePointerDown,
    handleResizeWheel,
    endPositionEditing,
  };
}
