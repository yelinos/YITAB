import { useEffect, useState } from 'react';
import EventBus from 'utils/eventbus';

const readLayoutFromStorage = () => {
  try {
    const raw = localStorage.getItem('desktopWidgetsLayout');
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

const useDesktopWidgetsLayout = () => {
  const [desktopWidgetsLayout, setDesktopWidgetsLayout] = useState(readLayoutFromStorage);

  useEffect(() => {
    const handleWidgetsLayout = (next) => {
      if (next && typeof next === 'object' && !Array.isArray(next)) {
        setDesktopWidgetsLayout(next);
        return;
      }
      setDesktopWidgetsLayout(readLayoutFromStorage());
    };

    EventBus.on('desktop-widgets-layout', handleWidgetsLayout);
    return () => EventBus.off('desktop-widgets-layout', handleWidgetsLayout);
  }, []);

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === 'widgets') {
        setDesktopWidgetsLayout(readLayoutFromStorage());
      }
    };
    EventBus.on('refresh', handleRefresh);
    return () => EventBus.off('refresh', handleRefresh);
  }, []);

  return desktopWidgetsLayout;
};

export { useDesktopWidgetsLayout as default, useDesktopWidgetsLayout };

