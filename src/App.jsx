import { useEffect, useState } from 'react';
import Background from 'features/background/Background';
import Search from 'features/search/Search';
import SettingsLauncher from 'features/settings/SettingsLauncher';
import { loadSettings, setDefaultSettings } from 'utils/settings';
import EventBus from 'utils/eventbus';

const useAppSetup = () => {
  useEffect(() => {
    const firstRun = localStorage.getItem('firstRun') === 'true';
    if (!firstRun) {
      setDefaultSettings();
      window.location.reload();
      return;
    }
    loadSettings();

    const refreshHandler = (data) => {
      // "other" is used for theme/font/custom css changes; some controls emit without category.
      if (data === 'other' || typeof data === 'undefined') {
        loadSettings(true);
      }
    };

    EventBus.on('refresh', refreshHandler);

    // Listen for system theme changes (for "auto" mode)
    const darkModeMediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      const storedTheme = localStorage.getItem('theme');
      if (storedTheme === 'auto') {
        loadSettings(true);
        EventBus.emit('refresh', 'other');
      }
    };

    // Use addEventListener with fallback for older browsers
    if (darkModeMediaQuery) {
      if (darkModeMediaQuery.addEventListener) {
        darkModeMediaQuery.addEventListener('change', handleSystemThemeChange);
      } else if (darkModeMediaQuery.addListener) {
        // Fallback for older browsers (Safari < 14, older Edge, etc.)
        darkModeMediaQuery.addListener(handleSystemThemeChange);
      }
    }

    return () => {
      EventBus.off('refresh', refreshHandler);
      if (darkModeMediaQuery) {
        if (darkModeMediaQuery.removeEventListener) {
          darkModeMediaQuery.removeEventListener('change', handleSystemThemeChange);
        } else if (darkModeMediaQuery.removeListener) {
          darkModeMediaQuery.removeListener(handleSystemThemeChange);
        }
      }
    };
  }, []);
};

const App = () => {
  const [showBackground, setShowBackground] = useState(localStorage.getItem('background') === 'true');
  const [showSearch, setShowSearch] = useState(localStorage.getItem('searchBar') !== 'false');

  useEffect(() => {
    const handleWheel = (event) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
      }
    };
    const handleKeydown = (event) => {
      if (!event.ctrlKey && !event.metaKey) {
        return;
      }

      const zoomKeys = new Set(['+', '-', '=', '_', '0']);
      const zoomCodes = new Set([
        'Equal',
        'Minus',
        'NumpadAdd',
        'NumpadSubtract',
        'Numpad0',
      ]);
      if (zoomKeys.has(event.key) || zoomCodes.has(event.code)) {
        event.preventDefault();
      }
    };
    const handleGesture = (event) => {
      event.preventDefault();
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeydown);
    window.addEventListener('gesturestart', handleGesture);
    window.addEventListener('gesturechange', handleGesture);
    window.addEventListener('gestureend', handleGesture);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeydown);
      window.removeEventListener('gesturestart', handleGesture);
      window.removeEventListener('gesturechange', handleGesture);
      window.removeEventListener('gestureend', handleGesture);
    };
  }, []);

  useEffect(() => {
    const refreshHandler = () => {
      setShowBackground(localStorage.getItem('background') === 'true');
      setShowSearch(localStorage.getItem('searchBar') !== 'false');
    };

    EventBus.on('refresh', refreshHandler);
    EventBus.on('toggle', refreshHandler);
    return () => {
      EventBus.off('refresh', refreshHandler);
      EventBus.off('toggle', refreshHandler);
    };
  }, []);

  useAppSetup();

  return (
    <>
      {showBackground && <Background />}
      <div id="center">
        {showSearch && <Search />}
      </div>
      <SettingsLauncher />
    </>
  );
};

export default App;
