import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { REFRESH_CATEGORY } from 'config/events';
import { useSettingsSync } from 'hooks/useSettingsSync';
import { local as localStorage } from 'utils/storage';

import { readScreenScale, getEnginesForMode } from '../layout/utils';
import { getEngineDropdownLayout } from '../layout/engineDropdownLayout';

const getEngineStorageKey = (mode) => {
  switch (mode) {
    case 'images':
      return 'imageEngine';
    case 'translate':
      return 'translateEngine';
    default:
      return 'searchEngine';
  }
};

const resolveSearchEngine = (id, mode = 'web') => {
  const available = getEnginesForMode(mode);
  return (
    available.find((engine) => engine.id === id) ||
    available.find((engine) => engine.id === 'google') ||
    available.find((engine) => engine.id === 'default') ||
    available[0]
  );
};

const readSearchEngine = (mode = 'web') => {
  const storageKey = getEngineStorageKey(mode);
  const id = localStorage.get(storageKey, 'default');
  return resolveSearchEngine(id, mode);
};

export default function useSearchEngines({
  searchMode,
  searchScale,
  positionLeft,
  positionTop,
  searchEngineLayout,
  isPositionEditing,
}) {
  const [currentEngine, setCurrentEngine] = useState(() => readSearchEngine(searchMode));
  const [showEngineList, setShowEngineList] = useState(false);
  const [dropdownLayout, setDropdownLayout] = useState(null);
  const engineDropdownRef = useRef(null);
  const engineButtonRef = useRef(null);

  const closeSearchEngineList = useCallback(() => {
    setShowEngineList(false);
    engineButtonRef.current?.focus({ preventScroll: true });
  }, []);

  const toggleSearchEngineList = useCallback(() => {
    setShowEngineList((previous) => !previous);
  }, []);

  const selectSearchEngine = useCallback(
    (engine) => {
      const storageKey = getEngineStorageKey(searchMode);
      localStorage.set(storageKey, engine.id);
      setCurrentEngine(engine);
      closeSearchEngineList();
    },
    [closeSearchEngineList, searchMode],
  );

  const handleSearchEngineKeyDown = useCallback(
    (event, engine) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectSearchEngine(engine);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeSearchEngineList();
      } else if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const options = [...engineDropdownRef.current.querySelectorAll('[role="option"]')];
        const index = options.indexOf(event.currentTarget);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
          : (index + (['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1) + options.length) % options.length;
        options[next]?.focus();
      }
    },
    [closeSearchEngineList, selectSearchEngine],
  );

  const handleEngineButtonKeyDown = useCallback((event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    setShowEngineList(true);
    engineDropdownRef.current?.querySelector('[aria-selected="true"]')?.focus();
  }, []);

  const updateDropdownLayout = useCallback(() => {
    if (!engineDropdownRef.current) {
      return;
    }

    const anchor = engineDropdownRef.current;
    const menu = anchor.querySelector('[role="listbox"]');
    const totalScale = readScreenScale() * (searchScale || 1);
    const barWidth = anchor.closest('.searchBar')?.getBoundingClientRect().width / totalScale;
    const next = getEngineDropdownLayout({
      anchor: anchor.getBoundingClientRect(),
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      scale: totalScale,
      preferredWidth: searchEngineLayout === 'horizontal' ? barWidth || 400 : 180,
      contentHeight: menu?.scrollHeight || 380,
    });
    setDropdownLayout((previous) => previous && Object.keys(next).every((key) => next[key] === previous[key])
      ? previous : next);
  }, [searchEngineLayout, searchScale]);

  useEffect(() => {
    setCurrentEngine(readSearchEngine(searchMode));
  }, [searchMode]);

  useSettingsSync(REFRESH_CATEGORY.SEARCH, () => {
    setCurrentEngine(readSearchEngine(searchMode));
  });

  useEffect(() => {
    if (isPositionEditing && showEngineList) {
      setShowEngineList(false);
    }
  }, [isPositionEditing, showEngineList]);

  useLayoutEffect(() => {
    if (!showEngineList) {
      return;
    }
    updateDropdownLayout();
  }, [
    positionLeft,
    positionTop,
    searchEngineLayout,
    searchMode,
    showEngineList,
    updateDropdownLayout,
  ]);

  useLayoutEffect(() => {
    if (showEngineList) {
      engineDropdownRef.current?.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
    }
  }, [showEngineList]);

  useEffect(() => {
    if (!showEngineList) {
      return;
    }
    const handleResize = () => updateDropdownLayout();
    const observer = new ResizeObserver(handleResize);
    const anchor = engineDropdownRef.current;
    if (anchor) observer.observe(anchor);
    const bar = anchor?.closest('.searchBar');
    if (bar) observer.observe(bar);
    window.addEventListener('resize', handleResize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [showEngineList, updateDropdownLayout]);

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
        closeSearchEngineList();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeSearchEngineList, showEngineList]);

  return {
    currentEngine,
    showEngineList,
    dropdownLayout,
    engineDropdownRef,
    engineButtonRef,
    handleEngineButtonKeyDown,
    toggleSearchEngineList,
    selectSearchEngine,
    handleSearchEngineKeyDown,
    getEnginesForMode,
  };
}
