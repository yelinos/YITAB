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
        <SettingsLauncher />
      </div>
    </>
  );
};

export default App;
