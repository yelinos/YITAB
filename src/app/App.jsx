/**
 * @module AppShell - 新标签页主应用容器
 *
 * @description 负责加载核心功能模块,监听设置变化,并管理页面级行为。
 *
 * @responsibilities
 * - 懒加载背景、图标、小组件并按设置显示
 * - 监听设置刷新事件并同步显示开关
 * - 处理页面缩放手势与可见性变化
 *
 * @input
 * - localStorage 中的配置项
 * - EventBus 刷新事件
 *
 * @output
 * - 渲染后的主界面结构
 *
 * @dependencies
 * - features/* 功能模块
 * - utils/settings 与 utils/eventbus
 */
import { Suspense, lazy, startTransition, useEffect, useState } from 'react';
import Search from 'features/search/Search';
import SettingsLauncher from 'features/settings/SettingsLauncher';
import { applyAnimationSettings, initializeDefaultSettings, loadSettings } from 'utils/settings';
import { readBoolSetting } from 'utils/settings/readers';
import { requestIdle, cancelIdle } from 'utils/settings/domUtils';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { local as localStorage } from 'utils/storage';

const Background = lazy(() => import('features/background/Background'));
const Icons = lazy(() => import('features/icons/Icons'));
const DesktopWidgets = lazy(() => import('features/widgets/DesktopWidgets'));

/**
 * 初始化设置与主题监听,并注册刷新事件。
 */
const useAppSetup = () => {
  useEffect(() => {
    const firstRun = localStorage.get('firstRun') === 'true';
    if (!firstRun) {
      const initialized = initializeDefaultSettings();
      if (initialized) {
        window.location.reload();
        return;
      }
    }
    const idleHandle = loadSettings(false, { defer: true });

    const refreshHandler = (data) => {
      // "other" 表示主题/字体/自定义 CSS 等变化,部分控件不会传入分类。
      if (data === REFRESH_CATEGORY.ANIMATION) {
        applyAnimationSettings();
        return;
      }
      if (data === REFRESH_CATEGORY.OTHER || typeof data === 'undefined') {
        loadSettings(true, { defer: true });
      }
    };

    EventBus.on(EVENT.REFRESH, refreshHandler);

    // 监听系统主题变化,用于 "auto" 模式。
    const darkModeMediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      const storedTheme = localStorage.get('theme');
      if (storedTheme === 'auto') {
        loadSettings(true, { defer: true });
        EventBus.emitBuffered(EVENT.REFRESH, REFRESH_CATEGORY.OTHER);
      }
    };

    // 优先使用 addEventListener,老浏览器使用 addListener 兜底。
    if (darkModeMediaQuery) {
      if (darkModeMediaQuery.addEventListener) {
        darkModeMediaQuery.addEventListener('change', handleSystemThemeChange);
      } else if (darkModeMediaQuery.addListener) {
        // 兼容旧版浏览器(Safari < 14, 旧版 Edge 等)。
        darkModeMediaQuery.addListener(handleSystemThemeChange);
      }
    }

    return () => {
      cancelIdle(idleHandle);
      EventBus.off(EVENT.REFRESH, refreshHandler);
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

/**
 * 新标签页主界面,按设置决定展示哪些模块。
 */
const App = () => {
  const [showBackground, setShowBackground] = useState(readBoolSetting('background'));
  const [showSearch, setShowSearch] = useState(readBoolSetting('searchBar', { defaultTrue: true }));
  const [showIcons, setShowIcons] = useState(readBoolSetting('iconBookmarks', { defaultTrue: true }));
  const [showDesktopWidgets, setShowDesktopWidgets] = useState(
    readBoolSetting('desktopWidgetTime') || readBoolSetting('desktopWidgetWeather'),
  );
  const [mountBackground, setMountBackground] = useState(false);
  const [mountIcons, setMountIcons] = useState(false);
  const [mountDesktopWidgets, setMountDesktopWidgets] = useState(false);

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
      setShowBackground(readBoolSetting('background'));
      setShowSearch(readBoolSetting('searchBar', { defaultTrue: true }));
      setShowIcons(readBoolSetting('iconBookmarks', { defaultTrue: true }));
      setShowDesktopWidgets(
        readBoolSetting('desktopWidgetTime') || readBoolSetting('desktopWidgetWeather'),
      );
    };

    EventBus.on(EVENT.REFRESH, refreshHandler);
    EventBus.on(EVENT.TOGGLE, refreshHandler);
    return () => {
      EventBus.off(EVENT.REFRESH, refreshHandler);
      EventBus.off(EVENT.TOGGLE, refreshHandler);
    };
  }, []);

  useEffect(() => {
    if (showBackground && !mountBackground) {
      const handle = requestIdle(() => startTransition(() => setMountBackground(true)), { timeout: 1200 });
      return () => cancelIdle(handle);
    }
  }, [mountBackground, showBackground]);

  useEffect(() => {
    if (showIcons && !mountIcons) {
      const handle = requestIdle(() => startTransition(() => setMountIcons(true)), { timeout: 2000 });
      return () => cancelIdle(handle);
    }
  }, [mountIcons, showIcons]);

  useEffect(() => {
    if (showDesktopWidgets && !mountDesktopWidgets) {
      const handle = requestIdle(
        () => startTransition(() => setMountDesktopWidgets(true)),
        { timeout: 1800 },
      );
      return () => cancelIdle(handle);
    }
  }, [mountDesktopWidgets, showDesktopWidgets]);

  useAppSetup();

  return (
    <>
      {showBackground && mountBackground ? (
        <Suspense fallback={null}>
          <Background />
        </Suspense>
      ) : null}
      <div id="center">
        {showDesktopWidgets && mountDesktopWidgets ? (
          <Suspense fallback={null}>
            <DesktopWidgets />
          </Suspense>
        ) : null}
        {showSearch && <Search />}
        {showIcons && mountIcons ? (
          <Suspense fallback={null}>
            <Icons />
          </Suspense>
        ) : null}
      </div>
      <SettingsLauncher />
    </>
  );
};

export default App;
