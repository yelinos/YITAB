import { useEffect, useState } from 'react';
import Background from 'features/background/Background';
import Search from 'features/search/Search';
import Icons from 'features/icons/Icons';
import SettingsLauncher from 'features/settings/SettingsLauncher';
import { applyAnimationSettings, loadSettings, setDefaultSettings } from 'utils/settings';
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
      if (data === 'animation') {
        applyAnimationSettings();
        return;
      }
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
        EventBus.emitBuffered('refresh', 'other');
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
  const [showIcons, setShowIcons] = useState(localStorage.getItem('iconBookmarks') !== 'false');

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
    const root = document.documentElement;
    const MOTION_ATTR = 'data-motion-paused';
    const VIDEO_PAUSED_ATTR = 'data-visibility-paused';

    const pauseVideos = (shouldPause) => {
      const videos = document.querySelectorAll('video');
      videos.forEach((video) => {
        if (shouldPause) {
          if (!video.paused && !video.ended) {
            video.setAttribute(VIDEO_PAUSED_ATTR, 'true');
            video.pause();
          }
          return;
        }

        if (video.getAttribute(VIDEO_PAUSED_ATTR) === 'true') {
          video.removeAttribute(VIDEO_PAUSED_ATTR);
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => { });
          }
        }
      });
    };

    const updateMotionState = () => {
      const shouldPause = document.visibilityState !== 'visible';
      if (shouldPause) {
        root.setAttribute(MOTION_ATTR, 'true');
      } else {
        root.removeAttribute(MOTION_ATTR);
      }
      pauseVideos(shouldPause);
    };

    updateMotionState();
    document.addEventListener('visibilitychange', updateMotionState);
    return () => document.removeEventListener('visibilitychange', updateMotionState);
  }, []);

  useEffect(() => {
    const refreshHandler = () => {
      setShowBackground(localStorage.getItem('background') === 'true');
      setShowSearch(localStorage.getItem('searchBar') !== 'false');
      setShowIcons(localStorage.getItem('iconBookmarks') !== 'false');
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
        {showIcons && <Icons />}
      </div>
      <SettingsLauncher />
    </>
  );
};

export default App;
