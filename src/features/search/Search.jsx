/* global chrome, browser */
import variables from 'config/variables';
import { memo, useEffect, useLayoutEffect, useState, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MdSearch, MdClose, MdTranslate, MdPublic, MdCameraAlt } from 'react-icons/md';
import { SiBaidu, SiDuckduckgo, SiGoogle } from 'react-icons/si';
import { TbBrandBing, TbBrandYahoo, TbBrandYandex } from 'react-icons/tb';
import { Tooltip } from 'components/Elements/Tooltip';
import EventBus from 'utils/eventbus';

import './search.scss';

import searchEngines from './search_engines.json';

// Custom icon for Youdao (有) - Stylized Character (Official Stroke Data)
const YoudaoIcon = (props) => (
  <svg viewBox="0 0 1024 1024" fill="currentColor" width="1em" height="1em" {...props}>
    <g transform="translate(0, 900) scale(1, -1)">
      <path d="M 472 626 Q 601 647 868 646 Q 890 646 896 656 Q 902 669 883 684 Q 817 730 754 712 Q 714 705 486 666 L 435 659 Q 306 644 162 625 Q 138 622 156 603 Q 190 572 233 581 Q 321 606 421 619 L 472 626 Z" />
      <path d="M 411 492 Q 442 549 472 626 L 486 666 Q 513 750 539 800 Q 546 810 540 821 Q 533 831 500 849 Q 476 861 466 857 Q 453 853 455 837 Q 465 753 437 664 Q 436 663 435 659 L 421 619 Q 354 462 198 305 Q 149 259 79 199 Q 72 190 78 188 Q 87 185 98 191 Q 291 290 388 451 L 411 492 Z" />
      <path d="M 426 226 Q 430 283 435 324 L 438 351 Q 442 421 448 444 Q 449 451 449 456 C 451 474 451 474 427 485 Q 418 491 411 492 C 383 504 381 480 388 451 Q 418 337 366 150 Q 356 120 344 99 Q 323 63 353 17 L 355 15 Q 362 0 372 6 Q 408 27 424 197 L 426 226 Z" />
      <path d="M 449 456 Q 525 472 604 489 Q 625 495 630 484 Q 651 429 649 119 Q 643 50 639 43 Q 635 37 615 41 Q 587 48 559 55 Q 540 61 540 51 Q 598 2 631 -35 Q 644 -54 660 -58 Q 670 -62 678 -52 Q 717 -1 716 52 Q 680 424 707 473 Q 719 492 707 503 Q 685 522 648 536 Q 629 543 614 536 Q 542 497 427 485 C 397 481 420 450 449 456 Z" />
      <path d="M 435 324 Q 441 323 452 324 Q 531 337 590 346 Q 615 350 605 364 Q 593 379 567 383 Q 536 386 438 351 C 410 341 405 326 435 324 Z" />
      <path d="M 424 197 Q 428 197 435 197 Q 526 209 593 215 Q 618 218 609 232 Q 599 248 572 253 Q 539 259 426 226 C 397 218 394 197 424 197 Z" />
    </g>
  </svg>
);

// Custom icon for Iciba (金山词霸) - Stylized Dictionary/Book
const IcibaIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="1em" height="1em" {...props}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <path d="M9 7h6" />
    <path d="M9 11h6" />
  </svg>
);

const SEARCH_SIZE_DEFAULT = 100;
const SEARCH_SIZE_MIN = 50;
const SEARCH_SIZE_MAX = 300;
const SEARCH_HEIGHT_DEFAULT = 52;
const SEARCH_HEIGHT_MIN = 24;
const SEARCH_HEIGHT_MAX = 80;
const SEARCH_LENGTH_DEFAULT = 400;
const SEARCH_LENGTH_MIN = 200;
const SEARCH_LENGTH_MAX_FALLBACK = 800;
const SEARCH_POSITION_STORAGE_KEY = 'searchPositionCustom';
const SEARCH_POSITION_EDIT_KEY = 'searchPositionEditing';
const DEFAULT_POSITION_RATIO = { x: 0.5, y: 0.3 };

const clampValue = (value, min, max) => Math.min(max, Math.max(min, value));
const getMaxSearchLength = (searchScale = 1) => {
  if (typeof window === 'undefined') {
    return SEARCH_LENGTH_MAX_FALLBACK;
  }

  const viewportWidth =
    window.innerWidth || document.documentElement?.clientWidth || SEARCH_LENGTH_MAX_FALLBACK;
  const safeScale = Number.isFinite(searchScale) && searchScale > 0 ? searchScale : 1;

  return Math.max(SEARCH_LENGTH_MIN, Math.floor(viewportWidth / safeScale));
};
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
  default: { Icon: MdPublic, accent: '#0A59F7' },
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

const SEARCH_ENGINE_LAYOUT_KEY = 'searchEngineLayout';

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
  const [dropdownPlacement, setDropdownPlacement] = useState('bottom');
  const [dropdownMaxHeight, setDropdownMaxHeight] = useState(null);
  const [isImageUploading, setIsImageUploading] = useState(false);
  const [uploadPreview, setUploadPreview] = useState(null); // 上传预览图片
  const [previewPlacement, setPreviewPlacement] = useState('top'); // 预览位置：top 或 bottom
  const [textareaHeight, setTextareaHeight] = useState(null); // textarea 扩展高度
  const [isMultiline, setIsMultiline] = useState(false); // 是否处于多行模式
  const engineDropdownRef = useRef(null);
  const imageInputRef = useRef(null);
  const searchStackRef = useRef(null);
  const textareaRef = useRef(null);
  const textareaMirrorRef = useRef(null);
  const resolveSearchEngineLayout = useCallback((mode = 'web') => {
    const modeValue = localStorage.getItem(`${SEARCH_ENGINE_LAYOUT_KEY}.${mode}`);
    if (modeValue === 'horizontal' || modeValue === 'vertical') {
      return modeValue;
    }
    return localStorage.getItem(SEARCH_ENGINE_LAYOUT_KEY) === 'horizontal' ? 'horizontal' : 'vertical';
  }, []);
  const resolveSearchSize = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchSize'));
    if (!Number.isFinite(storedValue) || storedValue <= 0) {
      return SEARCH_SIZE_DEFAULT;
    }

    return Math.max(SEARCH_SIZE_MIN, Math.min(SEARCH_SIZE_MAX, storedValue));
  }, []);
  const resolveSearchHeight = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchHeight'));
    if (!Number.isFinite(storedValue) || storedValue <= 0) {
      return SEARCH_HEIGHT_DEFAULT;
    }

    return Math.max(SEARCH_HEIGHT_MIN, Math.min(SEARCH_HEIGHT_MAX, storedValue));
  }, []);
  const resolveSearchLength = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchLength'));

    const storedSize = Number(localStorage.getItem('searchSize'));
    const safeSize =
      Number.isFinite(storedSize) && storedSize > 0 ? storedSize : SEARCH_SIZE_DEFAULT;
    const scale = Math.max(SEARCH_SIZE_MIN, Math.min(SEARCH_SIZE_MAX, safeSize)) / 100;
    const maxLength = getMaxSearchLength(scale);
    const defaultLength = Math.min(SEARCH_LENGTH_DEFAULT, maxLength);

    if (!Number.isFinite(storedValue) || storedValue <= 0) {
      return defaultLength;
    }

    return Math.max(SEARCH_LENGTH_MIN, Math.min(maxLength, storedValue));
  }, []);
  const resolveMultilineEnabled = useCallback(() => {
    // 默认启用多行模式
    return localStorage.getItem('searchMultiline') !== 'false';
  }, []);
  const resolveSearchOpacity = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchOpacity'));
    if (!Number.isFinite(storedValue)) {
      return 70; // 默认透明度
    }
    return Math.max(0, Math.min(100, storedValue));
  }, []);
  const resolveSearchRadius = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchRadius'));
    if (!Number.isFinite(storedValue)) {
      return 100; // 默认圆角（100 = 完全胶囊形）
    }
    return Math.max(0, Math.min(100, storedValue));
  }, []);
  const resolveSearchBlur = useCallback(() => {
    const storedValue = Number(localStorage.getItem('searchBlur'));
    if (!Number.isFinite(storedValue)) {
      return 40; // 默认模糊 40px
    }
    return Math.max(0, Math.min(100, storedValue));
  }, []);
  // 读取预设ID
  const resolveSearchPreset = useCallback(() => {
    return localStorage.getItem('searchStylePreset') || 'default';
  }, []);
  // 读取强调色
  const resolveSearchAccentColor = useCallback(() => {
    return localStorage.getItem('searchAccentColor') || '#0A59F7';
  }, []);
  const searchStyleRef = useRef(null);
  const presetClassRef = useRef('');
  if (!searchStyleRef.current) {
    const preset = resolveSearchPreset();
    searchStyleRef.current = {
      opacity: resolveSearchOpacity(),
      radius: resolveSearchRadius(),
      blur: resolveSearchBlur(),
      preset,
      accent: resolveSearchAccentColor(),
    };
    presetClassRef.current = `searchPreset-${preset}`;
  }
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
  const searchContainerRef = useRef(null);
  const searchMainRef = useRef(null);
  const initRetryRef = useRef(null);

  const updatePosition = useCallback((next) => {
    positionRef.current = next;
    setPosition(next);
  }, []);

  const applySearchStyleVars = useCallback(
    (heightOverride) => {
      const el = searchContainerRef.current;
      if (!el) {
        return;
      }
      const style = searchStyleRef.current;
      if (!style) {
        return;
      }
      const height = Number.isFinite(heightOverride) ? heightOverride : searchHeight;
      const maxRadius = height / 2;
      const calculatedRadius = (style.radius / 100) * maxRadius;
      el.style.setProperty('--search-opacity', style.opacity / 100);
      el.style.setProperty('--search-blur', `${style.blur}px`);
      el.style.setProperty('--search-radius', `${calculatedRadius}px`);
      el.style.setProperty('--search-accent', style.accent);
    },
    [searchHeight],
  );

  const applySearchPresetClass = useCallback((nextPreset) => {
    const el = searchContainerRef.current;
    if (!el) {
      return;
    }
    const preset = nextPreset || searchStyleRef.current?.preset || 'default';
    const nextClass = `searchPreset-${preset}`;
    const prevClass = presetClassRef.current;
    if (prevClass && prevClass !== nextClass) {
      el.classList.remove(prevClass);
    }
    if (!el.classList.contains(nextClass)) {
      el.classList.add(nextClass);
    }
    presetClassRef.current = nextClass;
  }, []);

  const syncSearchStyleFromStorage = useCallback(() => {
    searchStyleRef.current = {
      opacity: resolveSearchOpacity(),
      radius: resolveSearchRadius(),
      blur: resolveSearchBlur(),
      preset: resolveSearchPreset(),
      accent: resolveSearchAccentColor(),
    };
    applySearchStyleVars();
    applySearchPresetClass();
  }, [
    applySearchPresetClass,
    applySearchStyleVars,
    resolveSearchAccentColor,
    resolveSearchBlur,
    resolveSearchOpacity,
    resolveSearchPreset,
    resolveSearchRadius,
  ]);

  useEffect(() => {
    applySearchStyleVars();
  }, [applySearchStyleVars]);

  useEffect(() => {
    applySearchPresetClass();
  }, [applySearchPresetClass]);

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
    const isChinese = containsChinese(query);
    const openInNewTab = localStorage.getItem('searchOpenInNewTab') === 'true';

    // 根据设置选择打开方式
    const navigateTo = (url) => {
      if (openInNewTab) {
        window.open(url, '_blank');
      } else {
        window.location.href = url;
      }
    };

    // 构建 fallback URL（当浏览器原生 API 不可用时使用 Google）
    // 注意：图片搜索和翻译没有浏览器原生 API，所以默认使用 Google
    const buildFallbackUrl = () => {
      const encodedQuery = encodeURIComponent(query);
      if (isTranslate) {
        const targetLang = isChinese ? 'en' : 'zh-CN';
        return `https://translate.google.com/?sl=auto&tl=${targetLang}&text=${encodedQuery}`;
      }
      if (isImageSearch) {
        return `https://www.google.com/search?tbm=isch&q=${encodedQuery}`;
      }
      return `https://www.google.com/search?q=${encodedQuery}`;
    };

    // 默认搜索引擎：使用浏览器原生API
    if (engine.id === 'default') {
      // 图片/翻译搜索没有原生API，直接跳转到 Google
      if (isImageSearch || isTranslate) {
        navigateTo(buildFallbackUrl());
        return;
      }

      // 如果选择在新标签页打开，不使用原生API（原生API只能在当前标签页搜索）
      if (openInNewTab) {
        navigateTo(buildFallbackUrl());
        return;
      }

      // 通过 background script 调用浏览器搜索 API
      const runtime = globalThis.chrome?.runtime || globalThis.browser?.runtime;
      if (runtime?.sendMessage) {
        runtime.sendMessage({ type: 'search', query }, (response) => {
          // 如果搜索失败，使用 fallback
          if (!response?.success) {
            navigateTo(buildFallbackUrl());
          }
        });
        return;
      }

      // 如果 runtime 不可用，使用 fallback
      navigateTo(buildFallbackUrl());
      return;
    }

    // 其他搜索引擎：使用URL模板
    let template;
    if (isTranslate) {
      template = isChinese ? engine.translateToEn : engine.translateToZh;
    } else if (isImageSearch) {
      template = engine.imageTemplate;
    } else {
      template = engine.template;
    }

    navigateTo((template || buildFallbackUrl()).replace('{query}', encodeURIComponent(query)));
  }, [containsChinese, currentEngine, getSearchEngine, searchMode]);

  const searchScale = Math.max(
    SEARCH_SIZE_MIN,
    Math.min(SEARCH_SIZE_MAX, Number(searchSize) || SEARCH_SIZE_DEFAULT),
  ) / 100;

  const searchLengthMax = getMaxSearchLength(searchScale);

  useEffect(() => {
    if (searchLength <= searchLengthMax) {
      return;
    }
    localStorage.setItem('searchLength', String(searchLengthMax));
    setSearchLength(searchLengthMax);
    requestAnimationFrame(() => applyPositionFromRatio());
  }, [applyPositionFromRatio, searchLength, searchLengthMax]);

  const toggleSearchEngineList = useCallback(() => {
    setShowEngineList((previous) => !previous);
  }, []);

  const handleSearchInput = useCallback((event) => {
    setSearchValue(event.target.value);
  }, []);

  // 计算 textarea 自动高度
  const [expandOffset, setExpandOffset] = useState(0); // 向上扩展的偏移量
  const expandStateRef = useRef({ offset: 0, height: null }); // 使用 ref 避免依赖循环

  const resetTextareaExpansion = useCallback((clearMultiline = false) => {
    setTextareaHeight(null);
    setExpandOffset(0);
    expandStateRef.current = { offset: 0, height: null };
    if (clearMultiline) {
      setIsMultiline(false);
    }
  }, []);

  const ensureTextareaMirror = useCallback(() => {
    if (textareaMirrorRef.current) {
      return textareaMirrorRef.current;
    }
    const mirror = document.createElement('div');
    mirror.style.position = 'absolute';
    mirror.style.visibility = 'hidden';
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.wordWrap = 'break-word';
    mirror.style.top = '0';
    mirror.style.left = '-9999px';
    mirror.style.lineHeight = '1.5';
    mirror.style.padding = '0 8px 0 6px';
    document.body.appendChild(mirror);
    textareaMirrorRef.current = mirror;
    return mirror;
  }, []);

  const calculateTextareaHeight = useCallback(() => {
    const textarea = textareaRef.current;
    const searchStack = searchStackRef.current;
    if (!textarea || !searchStack) return;

    // 如果多行模式被禁用，不进行扩展
    if (!multilineEnabled) {
      resetTextareaExpansion(true);
      return;
    }

    // 获取基础高度（单行高度）- 逻辑像素
    const baseHeight = searchHeight;

    // 如果内容为空，直接重置为单行模式
    if (!textarea.value) {
      resetTextareaExpansion(true);
      return;
    }

    // 使用隐藏的 div 来测量内容高度，避免修改 textarea 的样式
    const measureDiv = ensureTextareaMirror();
    const computedStyle = getComputedStyle(textarea);
    const fontSize = Number.parseFloat(computedStyle.fontSize) || 16;
    const lineHeight = fontSize * 1.5;
    const multilineThreshold = lineHeight * 1.25;
    const paddingLeft = computedStyle.paddingLeft;
    const paddingRight = computedStyle.paddingRight;
    measureDiv.style.width = `${textarea.clientWidth}px`;
    measureDiv.style.fontSize = computedStyle.fontSize;
    measureDiv.style.fontFamily = computedStyle.fontFamily;
    measureDiv.style.padding = `0 ${paddingRight} 0 ${paddingLeft}`;
    measureDiv.textContent = textarea.value || ' ';
    const contentHeight = measureDiv.scrollHeight;

    const hasMultipleLines = textarea.value.includes('\n') || contentHeight > multilineThreshold;
    if (!hasMultipleLines) {
      resetTextareaExpansion(true);
      return;
    }

    setIsMultiline(true);

    // 计算需要的额外高度（逻辑像素）
    // padding = searchHeight / 2.5 + 4 ≈ 25px each side
    const paddingPerSide = Math.round(searchHeight / 2.5) + 4;
    const multilinePadding = paddingPerSide * 2;
    const desiredExtraHeight = Math.max(0, contentHeight - baseHeight + multilinePadding);

    if (desiredExtraHeight <= 0) {
      resetTextareaExpansion();
      return;
    }

    // 获取当前缩放比例
    const currentScale = searchScale;

    // 使用 searchStack 的位置作为稳定参考点
    const stackRect = searchStack.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const edgePadding = 20; // 距离屏幕边缘的安全距离（屏幕像素）
    const topReserve = 80; // 顶部预留空间

    // 基础屏幕高度（未扩展时的屏幕高度）
    const baseScreenHeight = baseHeight * currentScale;

    // 计算类型切换按钮的高度（用于确定搜索栏的基础位置）
    const toggleButtons = searchStack.querySelector('.searchTypeToggle');
    const toggleHeight = toggleButtons ? toggleButtons.getBoundingClientRect().height : 0;
    const stackGap = 16 * currentScale; // gap: 16px 在 CSS 中定义

    // 搜索栏的基础顶部位置 = stack 顶部 + 切换按钮高度 + 间距
    // 这个值是稳定的，不受 margin-top 扩展偏移影响
    const baseTop = stackRect.top + toggleHeight + stackGap;
    const baseBottom = baseTop + baseScreenHeight;

    // 向下可扩展空间（屏幕像素）：从基础底部到视口底部
    const maxSpaceBelowScreen = Math.max(0, viewportHeight - baseBottom - edgePadding);
    // 向上可扩展空间（屏幕像素）：从基础顶部到顶部预留区域
    const maxSpaceAboveScreen = Math.max(0, baseTop - edgePadding - topReserve);

    // 需要的额外高度（转换为屏幕像素）
    const desiredExtraHeightScreen = desiredExtraHeight * currentScale;

    // 总可用扩展空间（屏幕像素）
    const totalAvailableSpaceScreen = maxSpaceBelowScreen + maxSpaceAboveScreen;

    // 如果没有可用空间，使用当前状态
    if (totalAvailableSpaceScreen <= 0) {
      return;
    }

    // 实际可使用的扩展高度（屏幕像素，不超过可用空间）
    const actualExtraHeightScreen = Math.min(desiredExtraHeightScreen, totalAvailableSpaceScreen);

    // 计算向上偏移量（屏幕像素）：优先向下扩展，不够时再向上
    let upwardOffsetScreen = 0;
    if (actualExtraHeightScreen > maxSpaceBelowScreen) {
      // 向下空间不足，需要向上扩展
      upwardOffsetScreen = Math.min(actualExtraHeightScreen - maxSpaceBelowScreen, maxSpaceAboveScreen);
    }

    // 转换回逻辑像素
    const upwardOffset = Math.round(upwardOffsetScreen / currentScale);
    const actualExtraHeight = Math.round(actualExtraHeightScreen / currentScale);
    const newHeight = baseHeight + actualExtraHeight;

    // 稳定性检查：如果高度和偏移量没有实质性变化，跳过更新以避免跳动
    const prevState = expandStateRef.current;
    const heightDiff = Math.abs((prevState.height || baseHeight) - newHeight);
    const offsetDiff = Math.abs(prevState.offset - upwardOffset);

    // 只有当变化超过阈值时才更新（1px 以上视为实质性变化）
    if (heightDiff < 1 && offsetDiff < 1) {
      return;
    }

    // 更新 ref 和 state
    expandStateRef.current = { offset: upwardOffset, height: newHeight };
    setExpandOffset(upwardOffset);
    setTextareaHeight(newHeight);
  }, [searchHeight, multilineEnabled, searchScale, resetTextareaExpansion, ensureTextareaMirror]);

  // 监听搜索值变化，自动调整高度
  useEffect(() => {
    calculateTextareaHeight();
  }, [searchValue, calculateTextareaHeight]);

  useEffect(() => {
    return () => {
      if (textareaMirrorRef.current) {
        textareaMirrorRef.current.remove();
        textareaMirrorRef.current = null;
      }
    };
  }, []);

  // 监听多行模式开关变化，确保在 DOM 更新后重新计算高度
  useEffect(() => {
    if (multilineEnabled && searchValue) {
      // 使用 requestAnimationFrame 确保在 DOM 更新（wrap 属性变化）后再计算
      const rafId = requestAnimationFrame(() => {
        calculateTextareaHeight();
      });
      return () => cancelAnimationFrame(rafId);
    }
  }, [multilineEnabled, searchValue, calculateTextareaHeight]);

  // 处理键盘事件
  const handleTextareaKeyDown = useCallback((event) => {
    if (event.key === 'Enter') {
      if (event.shiftKey) {
        // Shift+Enter: 多行模式开启时允许换行，关闭时阻止
        if (!multilineEnabled) {
          event.preventDefault();
          return;
        }
        // 换行后需要重新计算高度
        setTimeout(() => calculateTextareaHeight(), 0);
      } else {
        // Enter: 执行搜索
        event.preventDefault();
        const value = searchValue || textareaRef.current?.value || 'yitab fast';
        runSearch(value);
      }
    }
  }, [searchValue, runSearch, calculateTextareaHeight, multilineEnabled]);

  // 创建积木坍塌碎裂效果
  const createCollapseEffect = useCallback((x, y) => {
    const colors = ['#333', '#555', '#666', '#444'];
    const blockCount = 5;

    for (let i = 0; i < blockCount; i++) {
      const block = document.createElement('div');
      const angle = Math.PI / 2 + (Math.random() - 0.5) * 0.8; // 主要向下，稍微左右分散
      const velocity = 15 + Math.random() * 20;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const width = 2 + Math.random() * 3;
      const height = 2 + Math.random() * 3;
      const rotation = Math.random() * 360;

      block.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        width: ${width}px;
        height: ${height}px;
        background: ${color};
        border-radius: 1px;
        pointer-events: none;
        z-index: 99999;
      `;

      document.body.appendChild(block);

      const startTime = performance.now();
      const duration = 350 + Math.random() * 150;

      const animate = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // 重力缓动
        const easeIn = progress * progress;

        const currentX = x + Math.cos(angle) * velocity * progress;
        const currentY = y + Math.sin(angle) * velocity * easeIn + progress * 25;
        const currentOpacity = 1 - progress;
        const currentRotation = rotation + progress * 90;

        block.style.left = `${currentX}px`;
        block.style.top = `${currentY}px`;
        block.style.opacity = currentOpacity;
        block.style.transform = `rotate(${currentRotation}deg)`;

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          block.remove();
        }
      };

      requestAnimationFrame(animate);
    }
  }, []);

  const clearSearchInput = useCallback((event) => {
    // 获取按钮位置并触发碎裂效果
    if (event && event.currentTarget) {
      const rect = event.currentTarget.getBoundingClientRect();
      createCollapseEffect(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    const element = textareaRef.current || document.getElementById('searchtext');
    if (element) {
      element.value = '';
      element.focus();
    }
    setSearchValue('');
    resetTextareaExpansion(true);
  }, [createCollapseEffect, resetTextareaExpansion]);

  // 以图搜图功能
  const handleImageUploadClick = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  // 压缩图片以加快上传速度（目标约1MB）
  const compressImage = useCallback((file, maxSize = 2000, quality = 0.85) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          // 计算压缩后的尺寸
          let { width, height } = img;
          if (width > maxSize || height > maxSize) {
            if (width > height) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            } else {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }

          // 使用 Canvas 压缩
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // 转换为 Blob
          canvas.toBlob(
            (blob) => {
              if (blob) {
                // 创建新的 File 对象
                const compressedFile = new File([blob], file.name, {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                resolve(file); // 压缩失败则使用原图
              }
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = () => resolve(file);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
  }, []);

  const handleImageUpload = useCallback(async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      return;
    }

    setIsImageUploading(true);

    // 计算预览位置：检查搜索栏上方是否有足够空间
    if (searchStackRef.current) {
      const rect = searchStackRef.current.getBoundingClientRect();
      const spaceAbove = rect.top;
      const previewHeight = 80; // 预览图高度 + margin
      setPreviewPlacement(spaceAbove >= previewHeight ? 'top' : 'bottom');
    }

    // 生成预览图片
    const reader = new FileReader();
    reader.onload = (e) => {
      setUploadPreview(e.target.result);
    };
    reader.readAsDataURL(file);

    // 检查是否启用压缩（默认启用）
    const shouldCompress = localStorage.getItem('compressUploadImage') !== 'false';
    const uploadFile = shouldCompress ? await compressImage(file) : file;
    const openInNewTab = localStorage.getItem('searchOpenInNewTab') === 'true';

    // 获取当前图片搜索引擎
    const imageEngineId = localStorage.getItem('imageEngine') || 'default';

    // 获取默认以图搜图引擎（用于不支持以图搜图的引擎）
    const defaultReverseEngine = localStorage.getItem('reverseImageEngine') || 'yandex';

    // 支持以图搜图的引擎列表（仅包含支持直接上传的引擎）
    const reverseImageEngines = {
      google: {
        action: 'https://lens.google.com/upload',
        fieldName: 'encoded_image',
      },
      // Yandex 配置仅保留供逻辑判断，实际上传走特殊通道
      yandex: {
        isSpecial: true,
      },
    };

    // 确定实际使用的引擎：如果当前引擎支持以图搜图则使用当前引擎，否则使用默认引擎
    const effectiveEngineId = reverseImageEngines[imageEngineId] ? imageEngineId : defaultReverseEngine;

    // 特殊处理：使用后台 Fetch 上传 (Yandex, Bing)
    if (reverseImageEngines[effectiveEngineId]?.isSpecial) {
      try {
        let searchUrl;

        // Yandex 处理逻辑
        if (effectiveEngineId === 'yandex') {
          // Yandex images-apphost API 需要 raw binary body
          const response = await fetch('https://yandex.ru/images-apphost/image-download', {
            method: 'POST',
            headers: {
              'Accept': '*/*',
              'Content-Type': uploadFile.type || 'image/jpeg',
            },
            body: uploadFile,
          });

          if (!response.ok) {
            throw new Error(`Yandex upload failed with status: ${response.status}`);
          }

          const data = await response.json();
          const url = data.url;
          if (!url) throw new Error('No URL in Yandex response');

          const encodedUrl = encodeURIComponent(url);
          searchUrl = `https://yandex.com/images/search?rpt=imageview&url=${encodedUrl}`;
        }

        if (searchUrl) {
          if (openInNewTab) {
            window.open(searchUrl, '_blank');
          } else {
            window.location.href = searchUrl;
          }
        }
      } catch (error) {
        console.error(`${effectiveEngineId} upload failed:`, error);
      }

      // 清理状态
      if (openInNewTab) {
        setTimeout(() => {
          setIsImageUploading(false);
          setUploadPreview(null);
        }, 3000);
      }
      event.target.value = '';
      return;
    }

    // 普通表单提交逻辑 (Google 等)
    const uploadConfig = reverseImageEngines[effectiveEngineId];

    // 如果没有找到配置（理论上不应该发生，因为有默认值），直接返回
    if (!uploadConfig) return;

    // 创建上传表单
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = uploadConfig.action;
    form.enctype = 'multipart/form-data';
    form.target = openInNewTab ? '_blank' : '_self';
    form.style.display = 'none';

    // 创建文件输入
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.name = uploadConfig.fieldName;

    // 使用 DataTransfer 设置压缩后的文件
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(uploadFile);
    fileInput.files = dataTransfer.files;
    form.appendChild(fileInput);

    if (uploadConfig.fields) {
      Object.entries(uploadConfig.fields).forEach(([name, value]) => {
        const hiddenInput = document.createElement('input');
        hiddenInput.type = 'hidden';
        hiddenInput.name = name;
        hiddenInput.value = value;
        form.appendChild(hiddenInput);
      });
    }

    document.body.appendChild(form);
    form.submit();

    // 延迟移除表单
    setTimeout(() => {
      if (document.body.contains(form)) {
        document.body.removeChild(form);
      }
    }, 100);

    // 如果在新标签页打开，需要手动清除预览状态
    if (openInNewTab) {
      setTimeout(() => {
        setIsImageUploading(false);
        setUploadPreview(null);
      }, 3000);
    }
    // 如果在当前页面跳转，页面会刷新，状态自动清除

    // 重置原始 input
    event.target.value = '';
  }, [compressImage]);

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

  const updateDropdownLayout = useCallback(() => {
    if (!engineDropdownRef.current) {
      return;
    }
    const anchor = engineDropdownRef.current.closest('.searchBar');
    if (!anchor) {
      return;
    }
    const rect = anchor.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const offset = 12;
    const availableBelow = Math.max(0, viewportHeight - rect.bottom - offset);
    const availableAbove = Math.max(0, rect.top - offset);
    const totalScale = getScreenScale() * searchScale || 1;
    const flipThreshold = 140;
    const shouldFlip = availableBelow < flipThreshold && availableAbove > availableBelow;
    const maxHeight = shouldFlip ? availableAbove : availableBelow;
    const normalizedMaxHeight = maxHeight / totalScale;

    setDropdownPlacement(shouldFlip ? 'top' : 'bottom');
    setDropdownMaxHeight(normalizedMaxHeight > 0 ? normalizedMaxHeight : null);
  }, [getScreenScale, searchScale]);

  // Switch engine when search mode changes
  useEffect(() => {
    setCurrentEngine(getSearchEngine(searchMode));
    setSearchEngineLayout(resolveSearchEngineLayout(searchMode));
  }, [searchMode, getSearchEngine, resolveSearchEngineLayout]);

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
        setSearchHeight(resolveSearchHeight());
        setSearchLength(resolveSearchLength());
        setSearchEngineLayout(resolveSearchEngineLayout(searchMode));
        setMultilineEnabled(resolveMultilineEnabled());
        setIsPositionEditing(localStorage.getItem(SEARCH_POSITION_EDIT_KEY) === 'true');
        // Re-read stored ratio for reset functionality
        positionRatioRef.current = readStoredRatio() || DEFAULT_POSITION_RATIO;
        applyPositionFromRatio();
        return;
      }
      if (category === 'searchStyle') {
        // 样式变更时更新透明度、模糊、圆角、预设和强调色
        syncSearchStyleFromStorage();
        return;
      }
      if (category === 'scale') {
        requestAnimationFrame(() => applyPositionFromRatio());
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [
    searchMode,
    getSearchEngine,
    resolveSearchSize,
    resolveSearchHeight,
    resolveSearchLength,
    resolveSearchEngineLayout,
    resolveMultilineEnabled,
    applyPositionFromRatio,
    syncSearchStyleFromStorage,
  ]);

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

  // Close size dropdown when clicking outside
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

  const handleSizeChange = useCallback((type, value) => {
    const numValue = Number(value);
    if (type === 'size') {
      const clamped = clampValue(numValue, SEARCH_SIZE_MIN, SEARCH_SIZE_MAX);
      localStorage.setItem('searchSize', clamped);
      setSearchSize(clamped);
    } else if (type === 'height') {
      const clamped = clampValue(numValue, SEARCH_HEIGHT_MIN, SEARCH_HEIGHT_MAX);
      localStorage.setItem('searchHeight', clamped);
      setSearchHeight(clamped);
    } else if (type === 'length') {
      const clamped = clampValue(numValue, SEARCH_LENGTH_MIN, getMaxSearchLength(searchScale));
      localStorage.setItem('searchLength', clamped);
      setSearchLength(clamped);
    }
    EventBus.emitBuffered('refresh', 'search');
  }, [searchScale]);

  const resetSizeToDefault = useCallback(() => {
    localStorage.setItem('searchSize', SEARCH_SIZE_DEFAULT);
    localStorage.setItem('searchHeight', SEARCH_HEIGHT_DEFAULT);
    localStorage.setItem('searchLength', SEARCH_LENGTH_DEFAULT);
    setSearchSize(SEARCH_SIZE_DEFAULT);
    setSearchHeight(SEARCH_HEIGHT_DEFAULT);
    setSearchLength(SEARCH_LENGTH_DEFAULT);
    EventBus.emitBuffered('refresh', 'search');
  }, []);

  useEffect(() => {
    if (isPositionEditing && showEngineList) {
      setShowEngineList(false);
    }
  }, [isPositionEditing, showEngineList]);

  useLayoutEffect(() => {
    if (!showEngineList) {
      setDropdownPlacement('bottom');
      setDropdownMaxHeight(null);
      return;
    }
    updateDropdownLayout();
  }, [position.left, position.top, searchEngineLayout, searchMode, searchSize, showEngineList, updateDropdownLayout]);

  useEffect(() => {
    if (!showEngineList) {
      return;
    }
    const handleResize = () => updateDropdownLayout();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [showEngineList, updateDropdownLayout]);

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
  const searchDropdownPlacementClass = dropdownPlacement === 'top' ? 'searchDropdownTop' : '';
  const searchDropdownClass = [
    'searchDropdown',
    searchEngineLayout === 'horizontal' ? 'searchDropdownHorizontal' : 'searchDropdownVertical',
    searchDropdownPlacementClass,
  ]
    .filter(Boolean)
    .join(' ');
  const searchDropdownStyle = dropdownMaxHeight
    ? { '--dropdown-max-height': `${dropdownMaxHeight}px` }
    : undefined;
  const searchComponentClass = [
    'searchComponents',
    isPositionEditing ? 'searchComponentsEditable' : '',
    isDragging ? 'searchComponentsDragging' : '',
    !isPositionReady ? 'searchComponentsInitializing' : '',
    presetClassRef.current, // 添加预设类名
  ]
    .filter(Boolean)
    .join(' ');
  // 计算圆角：0 = 完全直角(0px), 100 = 完全胶囊形(height/2)
  const searchStyleValues = searchStyleRef.current;
  const maxRadius = searchHeight / 2;
  const calculatedRadius = (searchStyleValues.radius / 100) * maxRadius;

  const searchComponentStyle = {
    left: `${position.left}px`,
    top: `${position.top}px`,
    '--search-scale': searchScale,
    '--search-height': `${searchHeight}px`,
    '--search-length': `${searchLength}px`,
    '--search-opacity': searchStyleValues.opacity / 100,
    '--search-blur': `${searchStyleValues.blur}px`,
    '--search-radius': `${calculatedRadius}px`,
    '--search-accent': searchStyleValues.accent,
  };

  return (
    <>
      {isPositionEditing
        ? createPortal(
          <div className="searchPositionToolbar">
            <span className="searchPositionHint">
              {variables.getMessage('widgets.search_position.hint')}
            </span>
            <div className="toolbarSizeControl" ref={sizeDropdownRef}>
              <button
                type="button"
                className="toolbarSizeBtn"
                onClick={() => setSizeDropdownOpen(!sizeDropdownOpen)}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                  <path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z" />
                </svg>
                <span>尺寸</span>
              </button>
              {sizeDropdownOpen && (
                <div className="toolbarSizeDropdown">
                  <div className="toolbarDropdownItem">
                    <label>大小</label>
                    <input
                      type="range"
                      min={SEARCH_SIZE_MIN}
                      max={SEARCH_SIZE_MAX}
                      step="5"
                      value={searchSize}
                      onChange={(e) => handleSizeChange('size', e.target.value)}
                    />
                    <span>{searchSize}%</span>
                  </div>
                  <div className="toolbarDropdownItem">
                    <label>长度</label>
                    <input
                      type="range"
                      min={SEARCH_LENGTH_MIN}
                      max={searchLengthMax}
                      step="10"
                      value={searchLength}
                      onChange={(e) => handleSizeChange('length', e.target.value)}
                    />
                    <span>{searchLength}px</span>
                  </div>
                  <div className="toolbarDropdownItem">
                    <label>高度</label>
                    <input
                      type="range"
                      min={SEARCH_HEIGHT_MIN}
                      max={SEARCH_HEIGHT_MAX}
                      step="2"
                      value={searchHeight}
                      onChange={(e) => handleSizeChange('height', e.target.value)}
                    />
                    <span>{searchHeight}px</span>
                  </div>
                  <button
                    type="button"
                    className="toolbarDropdownReset"
                    onClick={resetSizeToDefault}
                  >
                    重置默认
                  </button>
                </div>
              )}
            </div>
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
            <div className="searchStack" ref={searchStackRef}>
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
              {/* 图片上传预览 - 鸿蒙风格 */}
              {uploadPreview && (
                <div className={`searchUploadPreview ${previewPlacement === 'bottom' ? 'searchUploadPreviewBottom' : ''}`}>
                  <div className="searchUploadPreviewInner">
                    <img src={uploadPreview} alt="Upload preview" />
                    <div className="searchUploadPreviewOverlay" />
                    <div className="searchUploadPreviewShine" />
                  </div>
                </div>
              )}
              <form
                onSubmit={searchButton}
                className={`searchBar${isMultiline ? ' searchBarExpanded' : ''}`}
                style={{
                  ...(textareaHeight ? { '--textarea-height': `${textareaHeight}px` } : {}),
                  ...(expandOffset > 0 ? { '--expand-offset': `-${expandOffset}px` } : {}),
                }}
              >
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
                        style={searchDropdownStyle}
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
                <div className={`searchInputWrap ${searchMode === 'images' ? 'searchInputWrapWithCamera' : ''}${isMultiline ? ' searchInputWrapMultiline' : ''}`}>
                  <textarea
                    ref={textareaRef}
                    placeholder={variables.getMessage('widgets.search')}
                    id="searchtext"
                    className="searchInput searchTextarea"
                    value={searchValue}
                    onChange={handleSearchInput}
                    onKeyDown={handleTextareaKeyDown}
                    rows={1}
                    wrap={multilineEnabled ? 'soft' : 'off'}
                  />
                  {/* 以图搜图按钮 - 仅在图片搜索模式显示 */}
                  {searchMode === 'images' && (
                    <>
                      <input
                        ref={imageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        style={{ display: 'none' }}
                      />
                      <Tooltip title={variables.getMessage('widgets.search_type.image_search') || '以图搜图'}>
                        <button
                          type="button"
                          className={`searchImageUpload ${isImageUploading ? 'searchImageUploading' : ''}`}
                          onClick={handleImageUploadClick}
                          aria-label={variables.getMessage('widgets.search_type.image_search') || '以图搜图'}
                        >
                          <MdCameraAlt />
                        </button>
                      </Tooltip>
                    </>
                  )}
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
                <button
                  type="submit"
                  className="searchSubmit"
                  aria-label={variables.getMessage('widgets.search')}
                  title={variables.getMessage('widgets.search')}
                >
                  <MdSearch />
                </button>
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
