import { useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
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

    return () => {
      EventBus.off('refresh', refreshHandler);
    };
  }, []);
};

const App = () => {
  const [toastDisplayTime, setToastDisplayTime] = useState(
    Number(localStorage.getItem('toastDisplayTime') || 2500),
  );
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
      setToastDisplayTime(Number(localStorage.getItem('toastDisplayTime') || 2500));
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
      <ToastContainer
        position="top-center"
        autoClose={toastDisplayTime}
        newestOnTop={true}
        closeOnClick
        pauseOnFocusLoss
      />
      <div id="center">
        {showSearch && <Search />}
      </div>
      <SettingsLauncher />
    </>
  );
};

export default App;
