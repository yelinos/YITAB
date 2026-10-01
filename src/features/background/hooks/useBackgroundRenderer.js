import { local as localStorage } from 'utils/storage';
import { useEffect, useRef, useState } from 'react';
import EventBus from 'utils/eventbus';
import { EVENT, REFRESH_CATEGORY } from 'config/events';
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

    // Ensure the transition overlay exists (create once, re-use on updates).
    if (!overlayRef.current) {
      const overlay = document.createElement('div');
      overlay.id = 'backgroundOverlay';
      element.parentNode.insertBefore(overlay, element.nextSibling);
      overlayRef.current = overlay;
    }
    const overlay = overlayRef.current;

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
        const animationsEnabled = localStorage.get('animations') !== 'false';
        const transitionEnabled = localStorage.get('animBackgroundTransition') !== 'false';
        const shouldAnimate = !prefersReducedMotion && animationsEnabled && transitionEnabled;

        applyImageFilter();

        if (!shouldAnimate) {
          element.style.backgroundImage = `url(${backgroundData.url})`;
          overlay.style.transition = 'none';
          overlay.style.opacity = '0';
          overlay.style.backgroundImage = '';
          overlay.style.transform = 'none';
          hasRenderedRef.current = true;
          return;
        }

        const rawSpeed = Number(localStorage.get('animationSpeed'));
        const speedValue = Number.isFinite(rawSpeed) ? Math.min(2, Math.max(0.5, rawSpeed)) : 1;
        const speedScale = speedValue > 0 ? speedValue : 1;
        const transitionDurationMs = BASE_TRANSITION_DURATION / speedScale;
        const transitionDurationSec = transitionDurationMs / 1000;
        const transitionStyle = localStorage.get('animBackgroundTransitionStyle') || 'fade';
        const transitionEase = 'ease-in-out';
        const transitionProps = [`opacity ${transitionDurationSec}s ${transitionEase}`];
        let startTransform = 'none';
        let endTransform = 'none';

        if (transitionStyle === 'zoom') {
          startTransform = 'scale(1.04)';
          endTransform = 'scale(1)';
          transitionProps.push(`transform ${transitionDurationSec}s ${transitionEase}`);
        }

        if (transitionStyle === 'slide') {
          startTransform = 'translateY(2%)';
          endTransform = 'translateY(0)';
          transitionProps.push(`transform ${transitionDurationSec}s ${transitionEase}`);
        }

        // Set background color
        if (backgroundData.photoInfo?.colour) {
          element.style.backgroundColor = backgroundData.photoInfo.colour;
        }

        // Generate and show blur-hash on first render to provide a fast placeholder
        if (!hasRenderedRef.current && backgroundData.photoInfo?.blur_hash) {
          const blurHashUrl = generateBlurHashDataUrl(backgroundData.photoInfo.blur_hash, 32, 32);
          if (blurHashUrl && !signal.aborted) {
            element.style.backgroundImage = `url(${blurHashUrl})`;
          }
        }

        // Preload + decode the image before swapping to reduce main-thread jank.
        const finalUrl = backgroundData.url;
        const img = new Image();
        img.decoding = 'async';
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
        if (signal.aborted) return;

        // Reset overlay to invisible first, then transition via rAF (avoid forced reflows).
        overlay.style.transition = 'none';
        overlay.style.opacity = '0';
        overlay.style.backgroundImage = `url(${finalUrl})`;
        overlay.style.transform = startTransform;

        requestAnimationFrame(() => {
          if (signal.aborted) return;
          overlay.style.transition = transitionProps.join(', ');
          overlay.style.opacity = '1';
          overlay.style.transform = endTransform;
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
          overlay.style.transition = 'none';
          overlay.style.opacity = '0';
          overlay.style.backgroundImage = '';
          overlay.style.transform = startTransform;
        };

        transitionHandlerRef.current = finalize;
        overlay.addEventListener('transitionend', finalize);
        transitionTimeoutRef.current = window.setTimeout(
          () => finalize(),
          Math.max(0, transitionDurationMs) + 200,
        );
      } else if (backgroundData.style) {
        element.setAttribute('style', backgroundData.style);
        applyImageFilter();
        overlay.style.transition = 'none';
        overlay.style.opacity = '0';
        overlay.style.backgroundImage = '';
        overlay.style.transform = 'none';
        hasRenderedRef.current = true;
      } else {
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
    };
  }, [backgroundData.url, backgroundData.style, backgroundData.video, backgroundData.photoInfo]);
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
