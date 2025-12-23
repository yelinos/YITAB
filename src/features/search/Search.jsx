/* global chrome */
import variables from 'config/variables';
import { memo, useEffect, useLayoutEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MdSearch, MdClose, MdTranslate } from 'react-icons/md';
import { SiBaidu, SiDuckduckgo, SiGoogle } from 'react-icons/si';
import { TbBrandBing, TbBrandYahoo, TbBrandYandex } from 'react-icons/tb';
import { Tooltip } from 'components/Elements';
import EventBus from 'utils/eventbus';

import './search.scss';

import searchEngines from './search_engines.json';

// Custom icon for Youdao (有道)
const YoudaoIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em" {...props}>
    <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.15" />
    <text x="12" y="16" textAnchor="middle" fontSize="12" fontWeight="bold" fill="currentColor">有</text>
  </svg>
);

// Custom icon for Iciba/Kingsoft (金山词霸)
const IcibaIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em" {...props}>
    <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.15" />
    <text x="12" y="16" textAnchor="middle" fontSize="12" fontWeight="bold" fill="currentColor">金</text>
  </svg>
);

const SEARCH_SIZE_DEFAULT = 100;
const SEARCH_SIZE_MIN = 50;
const SEARCH_SIZE_MAX = 300;
const SEARCH_POSITION_STORAGE_KEY = 'searchPositionCustom';
const SEARCH_POSITION_EDIT_KEY = 'searchPositionEditing';
const DEFAULT_POSITION_RATIO = { x: 0.5, y: 0.3 };

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));
const normalizeRatio = (ratio) => {
  const x = Number(ratio?.x);
  const y = Number(ratio?.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return { x: clampValue(x, 0, 1), y: clampValue(y, 0, 1) };
};

const readStoredRatio = () => {
  try {
    const raw = localStorage.getItem(SEARCH_POSITION_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return normalizeRatio(JSON.parse(raw));
  } catch {
    return null;
  }
};

const ENGINE_STYLES = {
  default: { Icon: MdSearch, accent: null },
  google: { Icon: SiGoogle, accent: '#4285f4' },
  duckduckgo: { Icon: SiDuckduckgo, accent: '#de5833' },
  bing: { Icon: TbBrandBing, accent: '#008373' },
  yahoo: { Icon: TbBrandYahoo, accent: '#6001d2' },
  yahoo_jp: { Icon: TbBrandYahoo, accent: '#ff0033' },
  yandex: { Icon: TbBrandYandex, accent: '#ff0000' },
  baidu: { Icon: SiBaidu, accent: '#2932e1' },
  youdao: { Icon: YoudaoIcon, accent: '#e53935' },
  iciba: { Icon: IcibaIcon, accent: '#f57c00' },
};

function Search() {
  const [classList] = useState(
    localStorage.getItem('widgetStyle') === 'legacy' ? 'searchIcons old' : 'searchIcons',
  );

  // Get storage key for each search mode
  const getEngineStorageKey = useCallback((mode) => {
    switch (mode) {
      case 'images':
        return 'imageEngine';
      case 'translate':
        return 'translateEngine';
      default:
        return 'searchEngine';
    }
  }, []);

  // Filter engines by search mode
  const getEnginesForMode = useCallback((mode) => {
    return searchEngines.filter((engine) => {
      if (!engine.types) return true;
      return engine.types.includes(mode);
    });
  }, []);

  const resolveSearchEngine = useCallback((id, mode = 'web') => {
    const availableEngines = getEnginesForMode(mode);
    return (
      availableEngines.find((engine) => engine.id === id) ||
      availableEngines.find((engine) => engine.id === 'google') ||
      availableEngines.find((engine) => engine.id === 'default') ||
      availableEngines[0]
    );
  }, [getEnginesForMode]);

  const getSearchEngine = useCallback((mode = 'web') => {
    const storageKey = getEngineStorageKey(mode);
    const id = localStorage.getItem(storageKey) || 'default';
    return resolveSearchEngine(id, mode);
  }, [getEngineStorageKey, resolveSearchEngine]);

  const [searchMode, setSearchMode] = useState('web');
  const [currentEngine, setCurrentEngine] = useState(() => getSearchEngine('web'));
  const [showEngineList, setShowEngineList] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const engineDropdownRef = useRef(null);
  const resolveSearchEngineLayout = useCallback(() => {
    return localStorage.getItem('searchEngineLayout') === 'horizontal' ? 'horizontal' : 'vertical';
  }, []);
  const resolveSearchSize = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchSize'));
    if (!Number.isFinite(storedValue) || storedValue <= 0) {
      return SEARCH_SIZE_DEFAULT;
    }

    return Math.max(SEARCH_SIZE_MIN, Math.min(SEARCH_SIZE_MAX, storedValue));
  }, []);
  const [searchSize, setSearchSize] = useState(() => resolveSearchSize());
  const [searchEngineLayout, setSearchEngineLayout] = useState(() =>
    resolveSearchEngineLayout(),
  );
  const [isPositionEditing, setIsPositionEditing] = useState(
    localStorage.getItem(SEARCH_POSITION_EDIT_KEY) === 'true',
  );
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ left: 0, top: 0 });
  const [isPositionReady, setIsPositionReady] = useState(false);
  const positionRef = useRef(position);
  const positionRatioRef = useRef(readStoredRatio() || DEFAULT_POSITION_RATIO);
  const dragStateRef = useRef(null);
  const searchContainerRef = useRef(null);
  const searchMainRef = useRef(null);
  const initRetryRef = useRef(null);

  const updatePosition = useCallback((next) => {
    positionRef.current = next;
    setPosition(next);
  }, []);

  const getScreenScale = useCallback(() => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--screen-scale');
    const scale = Number(raw);
    return Number.isFinite(scale) && scale > 0 ? scale : 1;
  }, []);

  const getCenterMetrics = useCallback(() => {
    const center = document.getElementById('center');
    if (!center) {
      return null;
    }
    const scale = getScreenScale();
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
  }, [getScreenScale]);

  const toUnscaledPoint = useCallback((screenX, screenY, metrics) => {
    return {
      x: (screenX - metrics.originScreen.x) / metrics.scale + metrics.originUnscaled.x,
      y: (screenY - metrics.originScreen.y) / metrics.scale + metrics.originUnscaled.y,
    };
  }, []);

  const getSearchSize = useCallback((metrics) => {
    const rect = searchMainRef.current?.getBoundingClientRect();
    if (!rect) {
      return null;
    }
    // Get current search scale
    const currentSearchScale = Math.max(
      SEARCH_SIZE_MIN,
      Math.min(SEARCH_SIZE_MAX, Number(localStorage.getItem('searchSize')) || SEARCH_SIZE_DEFAULT),
    ) / 100;
    // rect is affected by both screenScale and searchScale
    const totalScale = metrics.scale * currentSearchScale;
    // Return base size and scaled size (in #center's coordinate system)
    const baseWidth = rect.width / totalScale;
    const baseHeight = rect.height / totalScale;
    return {
      width: baseWidth * currentSearchScale,  // Scaled size in #center coords
      height: baseHeight * currentSearchScale,
      rect,
    };
  }, []);

  const getPositionBounds = useCallback(() => {
    const metrics = getCenterMetrics();
    if (!metrics) {
      return null;
    }
    const size = getSearchSize(metrics);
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
  }, [getCenterMetrics, getSearchSize]);

  const persistRatio = useCallback((ratio) => {
    const normalized = normalizeRatio(ratio) || DEFAULT_POSITION_RATIO;
    positionRatioRef.current = normalized;
    localStorage.setItem(SEARCH_POSITION_STORAGE_KEY, JSON.stringify(normalized));
  }, []);

  const applyPositionFromRatio = useCallback((retryCount = 0) => {
    const bounds = getPositionBounds();
    if (!bounds) {
      // DOM not ready yet, retry with requestAnimationFrame
      if (retryCount < 20) {
        initRetryRef.current = requestAnimationFrame(() => {
          applyPositionFromRatio(retryCount + 1);
        });
      }
      return;
    }
    // On first few attempts, the DOM might not be fully rendered
    // Wait a bit more to ensure accurate measurements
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
    // Ensure position is within bounds
    left = clampValue(left, bounds.minLeft, bounds.maxLeft);
    top = clampValue(top, bounds.minTop, bounds.maxTop);
    updatePosition({ left, top });
    setIsPositionReady(true);
  }, [getPositionBounds, updatePosition]);

  useEffect(() => {
    if (localStorage.getItem('searchPosition')) {
      localStorage.removeItem('searchPosition');
    }
  }, []);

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

  // Detect if text contains Chinese characters
  const containsChinese = useCallback((text) => {
    // Match CJK Unified Ideographs and common Chinese punctuation
    const chineseRegex = /[\u4e00-\u9fff\u3400-\u4dbf]/;
    return chineseRegex.test(text);
  }, []);

  const runSearch = useCallback((value) => {
    const query = value || 'yitab fast';
    const engine = currentEngine || getSearchEngine();
    const isImageSearch = searchMode === 'images';
    const isTranslate = searchMode === 'translate';

    if (engine.id === 'default') {
      // Use Chrome Search API - respects user's default search engine (Chrome-only)
      if (!isImageSearch && !isTranslate && typeof chrome !== 'undefined' && chrome.search && chrome.search.query) {
        try {
          const result = chrome.search.query({
            text: query,
            disposition: 'CURRENT_TAB',
          });
          if (result && typeof result.catch === 'function') {
            result.catch(() => {
              window.location.href = `https://www.google.com/search?q=${encodeURIComponent(
                query,
              )}`;
            });
          }
        } catch {
          window.location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
        }
        return;
      }
      let fallbackUrl;
      if (isTranslate) {
        // Auto detect: Chinese -> English, Others -> Chinese
        const targetLang = containsChinese(query) ? 'en' : 'zh-CN';
        fallbackUrl = `https://translate.google.com/?sl=auto&tl=${targetLang}&text=${encodeURIComponent(query)}`;
      } else if (isImageSearch) {
        fallbackUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`;
      } else {
        fallbackUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
      }
      // Fallback to Google if API not available
      window.location.href = fallbackUrl;
      return;
    }

    let fallbackTemplate;
    let template;
    if (isTranslate) {
      // Auto detect: Chinese -> English, Others -> Chinese
      const isChinese = containsChinese(query);
      fallbackTemplate = isChinese
        ? 'https://translate.google.com/?sl=auto&tl=en&text={query}'
        : 'https://translate.google.com/?sl=auto&tl=zh-CN&text={query}';
      template = isChinese
        ? (engine.translateToEn || fallbackTemplate)
        : (engine.translateToZh || fallbackTemplate);
    } else if (isImageSearch) {
      fallbackTemplate = 'https://www.google.com/search?tbm=isch&q={query}';
      template = engine.imageTemplate || fallbackTemplate;
    } else {
      fallbackTemplate = 'https://www.google.com/search?q={query}';
      template = engine.template || fallbackTemplate;
    }
    window.location.href = template.replace('{query}', encodeURIComponent(query));
  }, [containsChinese, currentEngine, getSearchEngine, searchMode]);

  const toggleSearchEngineList = useCallback(() => {
    setShowEngineList((previous) => !previous);
  }, []);

  const handleSearchInput = useCallback((event) => {
    setSearchValue(event.target.value);
  }, []);

  const clearSearchInput = useCallback(() => {
    const element = document.getElementById('searchtext');
    if (element) {
      element.value = '';
      element.focus();
    }
    setSearchValue('');
  }, []);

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
    EventBus.emit('refresh', 'search');
  }, [getPositionBounds, persistRatio]);

  const handlePointerMove = useCallback((event) => {
    const dragState = dragStateRef.current;
    if (!dragState) {
      return;
    }
    const { metrics, size, offset } = dragState;
    const pointer = toUnscaledPoint(event.clientX, event.clientY, metrics);
    let left = pointer.x - offset.x;
    let top = pointer.y - offset.y;
    left = clampValue(left, dragState.minLeft, dragState.maxLeft);
    top = clampValue(top, dragState.minTop, dragState.maxTop);
    updatePosition({ left, top });
  }, [toUnscaledPoint, updatePosition]);

  const handlePointerUp = useCallback(() => {
    const dragState = dragStateRef.current;
    if (!dragState) {
      return;
    }
    const rangeLeft = dragState.maxLeft - dragState.minLeft;
    const rangeTop = dragState.maxTop - dragState.minTop;
    const ratio = {
      x: rangeLeft ? (positionRef.current.left - dragState.minLeft) / rangeLeft : 0,
      y: rangeTop ? (positionRef.current.top - dragState.minTop) / rangeTop : 0,
    };
    persistRatio(ratio);
    dragStateRef.current = null;
    setIsDragging(false);
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
  }, [handlePointerMove, persistRatio]);

  const handlePointerDown = useCallback((event) => {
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
    const rectLeft = bounds.size.rect.left;
    const rectTop = bounds.size.rect.top;
    const rectTopLeft = toUnscaledPoint(rectLeft, rectTop, bounds.metrics);
    const offset = {
      x: pointer.x - rectTopLeft.x,
      y: pointer.y - rectTopLeft.y,
    };
    dragStateRef.current = {
      metrics: bounds.metrics,
      size: bounds.size,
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
  }, [getPositionBounds, handlePointerMove, handlePointerUp, isPositionEditing, toUnscaledPoint]);

  const handleResizeWheel = useCallback((event) => {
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
      const ratio = {
        x: rangeLeft ? (positionRef.current.left - bounds.minLeft) / rangeLeft : 0,
        y: rangeTop ? (positionRef.current.top - bounds.minTop) / rangeTop : 0,
      };
      persistRatio(ratio);
    }
    const clamped = clampValue(nextValue, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX);
    localStorage.setItem('searchSize', clamped);
    setSearchSize(clamped);
  }, [getPositionBounds, isPositionEditing, persistRatio, searchSize]);

  const selectSearchEngine = useCallback((engine) => {
    const storageKey = getEngineStorageKey(searchMode);
    localStorage.setItem(storageKey, engine.id);
    setCurrentEngine(engine);
    setShowEngineList(false);
    // Don't emit refresh here - we've already updated the state directly
  }, [getEngineStorageKey, searchMode]);

  // Switch engine when search mode changes
  useEffect(() => {
    setCurrentEngine(getSearchEngine(searchMode));
  }, [searchMode, getSearchEngine]);

  const handleSearchEngineKeyDown = useCallback((event, engine) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectSearchEngine(engine);
    }
  }, [selectSearchEngine]);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'search') {
        // Re-read engine from storage for current mode
        setCurrentEngine(getSearchEngine(searchMode));
        setSearchSize(resolveSearchSize());
        setSearchEngineLayout(resolveSearchEngineLayout());
        setIsPositionEditing(localStorage.getItem(SEARCH_POSITION_EDIT_KEY) === 'true');
        // Re-read stored ratio for reset functionality
        positionRatioRef.current = readStoredRatio() || DEFAULT_POSITION_RATIO;
        applyPositionFromRatio();
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [searchMode, getSearchEngine, resolveSearchSize, resolveSearchEngineLayout, applyPositionFromRatio]);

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
    if (isPositionEditing && showEngineList) {
      setShowEngineList(false);
    }
  }, [isPositionEditing, showEngineList]);

  useEffect(() => {
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  useEffect(() => {
    if (!showEngineList) {
      return;
    }

    const handlePointerDown = (event) => {
      if (!engineDropdownRef.current) {
        return;
      }

      if (!engineDropdownRef.current.contains(event.target)) {
        setShowEngineList(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowEngineList(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showEngineList]);

  function searchButton(e) {
    e.preventDefault();
    const value =
      searchValue || document.getElementById('searchtext')?.value || 'yitab fast';
    runSearch(value);
  }

  const engineStyle = ENGINE_STYLES[currentEngine?.id] || ENGINE_STYLES.default;
  const EngineIcon = engineStyle.Icon || MdSearch;
  const engineButtonStyle = engineStyle.accent
    ? { '--engine-accent': engineStyle.accent }
    : undefined;
  const searchScale = Math.max(
    SEARCH_SIZE_MIN,
    Math.min(SEARCH_SIZE_MAX, Number(searchSize) || SEARCH_SIZE_DEFAULT),
  ) / 100;
  const searchDropdownClass =
    searchEngineLayout === 'horizontal'
      ? 'searchDropdown searchDropdownHorizontal'
      : 'searchDropdown searchDropdownVertical';
  const searchComponentClass = [
    'searchComponents',
    isPositionEditing ? 'searchComponentsEditable' : '',
    isDragging ? 'searchComponentsDragging' : '',
    !isPositionReady ? 'searchComponentsInitializing' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const searchComponentStyle = {
    left: `${position.left}px`,
    top: `${position.top}px`,
    '--search-scale': searchScale,
  };

  return (
    <>
      {isPositionEditing
        ? createPortal(
            <div className="searchPositionToolbar">
              <span className="searchPositionHint">
                {variables.getMessage('widgets.search_position.hint')}
              </span>
              <button
                type="button"
                className="searchPositionDone"
                onClick={endPositionEditing}
              >
                {variables.getMessage('widgets.search_position.done')}
              </button>
            </div>,
            document.body,
          )
        : null}
      <div
        ref={searchContainerRef}
        className={searchComponentClass}
        style={searchComponentStyle}
        onPointerDown={handlePointerDown}
        onWheel={handleResizeWheel}
      >
        <div
          className="searchMain"
          ref={searchMainRef}
        >
          <div className="searchRow">
            <div className="searchStack">
              <div
                className="searchTypeToggle"
                role="group"
                aria-label={variables.getMessage('widgets.search_type.label')}
              >
                <button
                  type="button"
                  className={`searchTypeOption${searchMode === 'web' ? ' searchTypeActive' : ''}`}
                  onClick={() => setSearchMode('web')}
                  aria-pressed={searchMode === 'web'}
                >
                  {variables.getMessage('widgets.search_type.web')}
                </button>
                <button
                  type="button"
                  className={`searchTypeOption${searchMode === 'images' ? ' searchTypeActive' : ''}`}
                  onClick={() => setSearchMode('images')}
                  aria-pressed={searchMode === 'images'}
                >
                  {variables.getMessage('widgets.search_type.images')}
                </button>
                <button
                  type="button"
                  className={`searchTypeOption${searchMode === 'translate' ? ' searchTypeActive' : ''}`}
                  onClick={() => setSearchMode('translate')}
                  aria-pressed={searchMode === 'translate'}
                >
                  {variables.getMessage('widgets.search_type.translate')}
                </button>
              </div>
              <form onSubmit={searchButton} className="searchBar">
                <div className={classList}>
                  <div className="searchEngineSelector" ref={engineDropdownRef}>
                    <Tooltip
                      title={`${variables.getMessage(
                        'modals.main.settings.sections.search.search_engine',
                      )}: ${currentEngine?.name || 'Google'}`}
                    >
                      <button
                        className="navbarButton searchEngineButton"
                        type="button"
                        onClick={toggleSearchEngineList}
                        aria-haspopup="listbox"
                        aria-expanded={showEngineList}
                        aria-controls="search-engine-list"
                        style={engineButtonStyle}
                        aria-label={`${variables.getMessage(
                          'modals.main.settings.sections.search.search_engine',
                        )}: ${currentEngine?.name || 'Google'}`}
                      >
                        <EngineIcon />
                      </button>
                    </Tooltip>
                    {showEngineList ? (
                      <div
                        className={searchDropdownClass}
                        role="listbox"
                        aria-label={variables.getMessage(
                          'modals.main.settings.sections.search.search_engine',
                        )}
                        id="search-engine-list"
                      >
                        {getEnginesForMode(searchMode).map((engine) => {
                          const isActive = engine.id === currentEngine?.id;
                          const entryStyle = ENGINE_STYLES[engine.id] || ENGINE_STYLES.default;
                          const EntryIcon = entryStyle.Icon || MdSearch;
                          const entryIconStyle = entryStyle.accent
                            ? { color: entryStyle.accent }
                            : undefined;
                          return (
                            <button
                              key={engine.id}
                              type="button"
                              role="option"
                              aria-selected={isActive}
                              className={isActive ? 'searchDropdownListActive' : undefined}
                              onClick={() => selectSearchEngine(engine)}
                              onKeyDown={(event) => handleSearchEngineKeyDown(event, engine)}
                            >
                              <EntryIcon className="searchDropdownIcon" style={entryIconStyle} />
                              <span className="searchDropdownLabel">{engine.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
                <div className="searchInputWrap">
                  <input
                    type="text"
                    placeholder={variables.getMessage('widgets.search')}
                    id="searchtext"
                    className="searchInput"
                    value={searchValue}
                    onChange={handleSearchInput}
                  />
                  {searchValue ? (
                    <button
                      type="button"
                      className="searchClear"
                      onClick={clearSearchInput}
                      aria-label={variables.getMessage('widgets.search_type.clear')}
                    >
                      <MdClose />
                    </button>
                  ) : null}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const MemoizedSearch = memo(Search);
export { MemoizedSearch as default, MemoizedSearch as Search };
