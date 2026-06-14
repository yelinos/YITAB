import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';

import searchEngines from '../search_engines.json';
import { readScreenScale } from '../layout/utils';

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

const getEnginesForMode = (mode) =>
  searchEngines.filter((engine) => {
    if (!engine.types) {
      return true;
    }
    return engine.types.includes(mode);
  });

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
  const [dropdownPlacement, setDropdownPlacement] = useState('bottom');
  const [dropdownMaxHeight, setDropdownMaxHeight] = useState(null);
  const engineDropdownRef = useRef(null);

  const toggleSearchEngineList = useCallback(() => {
    setShowEngineList((previous) => !previous);
  }, []);

  const selectSearchEngine = useCallback(
    (engine) => {
      const storageKey = getEngineStorageKey(searchMode);
      localStorage.set(storageKey, engine.id);
      setCurrentEngine(engine);
      setShowEngineList(false);
    },
    [searchMode],
  );

  const handleSearchEngineKeyDown = useCallback(
    (event, engine) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectSearchEngine(engine);
      }
    },
    [selectSearchEngine],
  );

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
    const totalScale = readScreenScale() * (searchScale || 1);
    const flipThreshold = 140;
    const shouldFlip = availableBelow < flipThreshold && availableAbove > availableBelow;
    const maxHeight = shouldFlip ? availableAbove : availableBelow;
    const normalizedMaxHeight = maxHeight / (totalScale || 1);

    setDropdownPlacement(shouldFlip ? 'top' : 'bottom');
    setDropdownMaxHeight(normalizedMaxHeight > 0 ? normalizedMaxHeight : null);
  }, [searchScale]);

  useEffect(() => {
    setCurrentEngine(readSearchEngine(searchMode));
  }, [searchMode]);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'search') {
        setCurrentEngine(readSearchEngine(searchMode));
      }
    };

    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, [searchMode]);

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
  }, [
    positionLeft,
    positionTop,
    searchEngineLayout,
    searchMode,
    showEngineList,
    updateDropdownLayout,
  ]);

  useEffect(() => {
    if (!showEngineList) {
      return;
    }
    const handleResize = () => updateDropdownLayout();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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

  return {
    currentEngine,
    showEngineList,
    dropdownPlacement,
    dropdownMaxHeight,
    engineDropdownRef,
    toggleSearchEngineList,
    selectSearchEngine,
    handleSearchEngineKeyDown,
    getEnginesForMode,
  };
}

