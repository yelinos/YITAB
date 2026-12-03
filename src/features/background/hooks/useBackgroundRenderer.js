import { useEffect, useRef, useState } from 'react';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
import { finishStartup } from 'utils/startupPaint';
import { initialBackground } from '../../../startup/model';
import { rememberBackground } from '../../../startup/preview';
import { generateBlurHashDataUrl } from '../api/blurHash';
import { getBackgroundFilterStyle, getBackgroundImageFilterStyle, getBackgroundOverlayStyle } from '../api/backgroundFilters';

// Constants
const BASE_TRANSITION_DURATION = 1200; // milliseconds

/**
 * Hook for rendering backgrounds to the DOM
 */
export function useBackgroundRenderer(backgroundData) {
  const abortControllerRef = useRef(null);
  const overlayRef = useRef(null);
  const transitionHandlerRef = useRef(null);
  const transitionTimeoutRef = useRef(null);
  const hasRenderedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (overlayRef.current) {
        overlayRef.current.remove();
        overlayRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (backgroundData.video) return;

    const element = document.getElementById('backgroundImage');
    if (!element) return;

    let overlay = overlayRef.current;

    // Abort any pending image loads
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const { signal } = abortControllerRef.current;

    // Remove any previous transition handler to avoid leaks across rapid updates.
    if (transitionHandlerRef.current && overlay) {
      overlay.removeEventListener('transitionend', transitionHandlerRef.current);
      transitionHandlerRef.current = null;
    }
    if (transitionTimeoutRef.current) {
      window.clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
    overlay?.classList.remove('is-transitioning');

    const clearOverlay = () => {
      if (!overlay) return;
      overlay.style.transition = 'none';
      overlay.style.opacity = '0';
      overlay.style.backgroundImage = '';
      overlay.style.transform = 'none';
      overlay.classList.remove('is-transitioning');
    };

    const applyImageFilter = () => {
      const filter = getBackgroundImageFilterStyle();
      const brightnessOverlay = getBackgroundOverlayStyle();

      const apply = (el) => {
        if (!el) return;
        if (!filter || filter === 'none') {
          el.style.removeProperty('filter');
          el.style.removeProperty('-webkit-filter');
          return;
        }
        el.style.filter = filter;
        el.style.webkitFilter = filter;
      };

      apply(element);
      apply(overlay);

      const overlayElement = document.getElementById('backgroundFilterOverlay');
      if (overlayElement) {
        overlayElement.style.backgroundColor = brightnessOverlay.backgroundColor;
      }
    };

    const applyBackground = async () => {
      if (signal.aborted) return;

      if (backgroundData.url) {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const shouldAnimate = hasRenderedRef.current && !prefersReducedMotion;

        applyImageFilter();

        const initial = initialBackground();
        if (!hasRenderedRef.current && initial?.data.url === backgroundData.url && initial.preview) {
          element.style.backgroundImage = `url(${JSON.stringify(initial.preview)})`;
          initial.previewReady.then((ready) => {
            if (ready && !signal.aborted) finishStartup();
          });
        }

        // Set background color
        if (backgroundData.photoInfo?.colour) {
          element.style.backgroundColor = backgroundData.photoInfo.colour;
        }

        // Generate and show blur-hash on first render to provide a fast placeholder
        if (!hasRenderedRef.current && !initial?.preview && backgroundData.photoInfo?.blur_hash) {
          const blurHashUrl = generateBlurHashDataUrl(backgroundData.photoInfo.blur_hash, 32, 32);
          if (blurHashUrl && !signal.aborted) {
            element.style.backgroundImage = `url(${blurHashUrl})`;
          }
        }

        // Preload + decode the image before swapping to reduce main-thread jank.
        const finalUrl = backgroundData.url;
        const img = new Image();
        img.decoding = 'async';
        img.fetchPriority = hasRenderedRef.current ? 'auto' : 'high';
        img.src = finalUrl;

        try {
          if (typeof img.decode === 'function') {
            await img.decode();
          } else {
            await new Promise((resolve) => {
              img.onload = resolve;
              img.onerror = resolve;
            });
          }
        } catch {
          // decode() can reject for cross-origin images; fallback to swap anyway.
        }
        if (signal.aborted || img.naturalWidth === 0) return;

        // 首张解码后直接呈现，避免从空白底色淡入，也不分配第二张全屏纹理。
        if (!shouldAnimate) {
          element.style.backgroundImage = `url(${finalUrl})`;
          clearOverlay();
          hasRenderedRef.current = true;
          finishStartup();
          rememberBackground({ url: backgroundData.url, type: backgroundData.type, video: backgroundData.video, photoInfo: backgroundData.photoInfo }, img);
          return;
        }

        if (!overlay) {
          overlay = document.createElement('div');
          overlay.id = 'backgroundOverlay';
          element.parentNode.insertBefore(overlay, element.nextSibling);
          overlayRef.current = overlay;
          applyImageFilter();
        }

        // Reset overlay to invisible first, then transition via rAF (avoid forced reflows).
        overlay.classList.add('is-transitioning');
        overlay.style.transition = 'none';
        overlay.style.opacity = '0';
        overlay.style.backgroundImage = `url(${finalUrl})`;
        overlay.style.transform = 'none';

        requestAnimationFrame(() => {
          if (signal.aborted) return;
          overlay.style.transition = `opacity ${BASE_TRANSITION_DURATION / 1000}s ease-in-out`;
          overlay.style.opacity = '1';
        });

        const finalize = (event) => {
          if (event?.propertyName && event.propertyName !== 'opacity') {
            return;
          }
          overlay.removeEventListener('transitionend', finalize);
          transitionHandlerRef.current = null;
          if (transitionTimeoutRef.current) {
            window.clearTimeout(transitionTimeoutRef.current);
            transitionTimeoutRef.current = null;
          }
          if (signal.aborted) return;

          element.style.backgroundImage = `url(${finalUrl})`;
          hasRenderedRef.current = true;
          clearOverlay();
          rememberBackground({ url: backgroundData.url, type: backgroundData.type, video: backgroundData.video, photoInfo: backgroundData.photoInfo }, img);
        };

        transitionHandlerRef.current = finalize;
        overlay.addEventListener('transitionend', finalize);
        transitionTimeoutRef.current = window.setTimeout(
          () => finalize(),
          BASE_TRANSITION_DURATION + 200,
        );
      } else if (backgroundData.style) {
        element.setAttribute('style', backgroundData.style);
        applyImageFilter();
        clearOverlay();
        hasRenderedRef.current = true;
        finishStartup();
      } else if (!hasRenderedRef.current) {
        // 换图请求的空状态不清空上一张，等新图解码完成再交接。
        element.style.backgroundImage = '';
      }
    };

    applyBackground();

    return () => {
      // Abort pending image loads
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Remove any pending transition handler on updates/unmount.
      if (transitionHandlerRef.current && overlay) {
        overlay.removeEventListener('transitionend', transitionHandlerRef.current);
        transitionHandlerRef.current = null;
      }
      if (transitionTimeoutRef.current) {
        window.clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = null;
      }
      overlay?.classList.remove('is-transitioning');
    };
  }, [backgroundData.url, backgroundData.style, backgroundData.video, backgroundData.photoInfo, backgroundData.type]);
}

/**
 * 滤镜/亮度设置变化时触发重算的刷新分类。
 * OTHER 覆盖主题切换(light/dark 亮度键不同)与导入设置等场景。
 */
const FILTER_REFRESH_CATEGORIES = [REFRESH_CATEGORY.BACKGROUND_EFFECT, REFRESH_CATEGORY.OTHER];

/**
 * 读取 localStorage 中的滤镜设置并跟随刷新事件重算。
 * 原先两个 hook 用 useMemo([]) 只在挂载时计算一次，设置变化后 React 侧持有
 * 的值永久过期;虽然 useBackgroundEvents 会直接写 DOM 兜底，但 React 与 DOM
 * 双数据源容易在新元素渲染(如视频换源)时闪回旧值，这里统一让 React 侧保持新鲜。
 */
const useReactiveFilterStyle = (computeStyle) => {
  const computeRef = useRef(computeStyle);
  computeRef.current = computeStyle;

  const [style, setStyle] = useState(() => computeStyle());

  useEffect(() => {
    const handleRefresh = (category) => {
      if (category === undefined || FILTER_REFRESH_CATEGORIES.includes(category)) {
        setStyle((previous) => {
          const next = computeRef.current();
          const prevValue = previous.filter ?? previous.backgroundColor;
          const nextValue = next.filter ?? next.backgroundColor;
          return prevValue === nextValue ? previous : next;
        });
      }
    };
    EventBus.on(EVENT.REFRESH, handleRefresh);
    return () => EventBus.off(EVENT.REFRESH, handleRefresh);
  }, []);

  return style;
};

/**
 * Hook to get computed filter styles (legacy - for video backgrounds)
 */
export function useBackgroundFilters() {
  return useReactiveFilterStyle(() => {
    const filter = getBackgroundFilterStyle();
    return { filter, WebkitFilter: filter };
  });
}

/**
 * Hook to get computed overlay filter styles
 */
export function useBackgroundOverlayFilters() {
  return useReactiveFilterStyle(() => getBackgroundOverlayStyle());
}
