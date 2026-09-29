import { local as localStorage } from 'utils/storage';
import { useEffect } from 'react';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { getBackgroundFilterStyle, getBackgroundImageFilterStyle, getBackgroundOverlayStyle } from '../api/backgroundFilters';

/**
 * Hook for handling EventBus background events
 */
export function useBackgroundEvents(backgroundData, refreshBackground) {
  useEffect(() => {
    let filterTimer = null;
    let lastVideoFilter = null;
    let lastImageFilter = null;
    let lastOverlayColor = null;

    const handleVisibilityToggle = () => {
      const element = document.getElementById(
        backgroundData.video ? 'backgroundVideo' : 'backgroundImage',
      );
      const isEnabled = localStorage.get('background') !== 'false';

      if (!isEnabled) {
        element?.style.setProperty('display', 'none');
        return;
      }

      element?.style.setProperty('display', 'block');

      // Check if refresh needed
      const type = localStorage.get('backgroundType');
      const customBgList = localStorage.getObject('customBackground', []);
      const currentCustomUrl = Array.isArray(customBgList) && customBgList.length > 0
        ? customBgList[Math.floor(Math.random() * customBgList.length)]
        : null;
      const needsRefresh =
        type !== backgroundData.type ||
        (backgroundData.type === 'custom' && currentCustomUrl !== backgroundData.url);

      if (needsRefresh) refreshBackground();
    };

    const applyFilters = () => {
      // For video backgrounds, apply filters directly to the video element
      if (backgroundData.video) {
        const filter = getBackgroundFilterStyle();
        const element = document.getElementById('backgroundVideo');
        if (element && lastVideoFilter !== filter) {
          lastVideoFilter = filter;
          element.style.filter = filter;
          element.style.webkitFilter = filter;
        }
      } else {
        // For image backgrounds, apply filters to the background elements (cheaper than backdrop-filter).
        const filter = getBackgroundImageFilterStyle();
        const imageElement = document.getElementById('backgroundImage');
        const transitionOverlayElement = document.getElementById('backgroundOverlay');

        if (lastImageFilter !== filter) {
          const targets = [imageElement, transitionOverlayElement].filter(Boolean);
          if (targets.length) {
            lastImageFilter = filter;
            targets.forEach((el) => {
              if (!filter || filter === 'none') {
                el.style.removeProperty('filter');
                el.style.removeProperty('-webkit-filter');
                return;
              }
              el.style.filter = filter;
              el.style.webkitFilter = filter;
            });
          }
        }

        // Brightness is handled by a simple overlay to preserve existing behavior.
        const overlayElement = document.getElementById('backgroundFilterOverlay');
        if (overlayElement) {
          const overlayStyle = getBackgroundOverlayStyle();
          const nextOverlayColor = overlayStyle.backgroundColor;
          if (lastOverlayColor !== nextOverlayColor) {
            lastOverlayColor = nextOverlayColor;
            overlayElement.style.backgroundColor = nextOverlayColor;
          }
        }
      }
    };

    const scheduleApplyFilters = () => {
      if (filterTimer) {
        clearTimeout(filterTimer);
        filterTimer = null;
      }

      const isInteracting = document.documentElement?.getAttribute('data-settings-interacting') === 'true';
      const delay = isInteracting ? 140 : 0;
      if (delay === 0) {
        applyFilters();
        return;
      }

      filterTimer = setTimeout(() => {
        filterTimer = null;
        applyFilters();
      }, delay);
    };

    const handleEvent = (event) => {
      if (event === REFRESH_CATEGORY.WELCOME_LANGUAGE) {
        localStorage.setObject('welcomeImage', backgroundData);
      } else if (event === REFRESH_CATEGORY.BACKGROUND) {
        handleVisibilityToggle();
      } else if (['backgroundwelcome', 'backgroundrefresh'].includes(event)) {
        refreshBackground();
      } else if (event === REFRESH_CATEGORY.BACKGROUND_EFFECT || event === REFRESH_CATEGORY.OTHER) {
        scheduleApplyFilters();
      }
    };

    EventBus.on(EVENT.REFRESH, handleEvent);
    applyFilters();
    return () => {
      EventBus.off(EVENT.REFRESH, handleEvent);
      if (filterTimer) {
        clearTimeout(filterTimer);
        filterTimer = null;
      }
    };
  }, [backgroundData, refreshBackground]);
}
