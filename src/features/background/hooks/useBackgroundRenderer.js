import { useEffect, useRef, useMemo } from 'react';
import { createBlobUrl } from '../api/blobUrl';
import { generateBlurHashDataUrl } from '../api/blurHash';
import { getBackgroundFilterStyle, getBackgroundOverlayStyle } from '../api/backgroundFilters';

// Constants
const BASE_TRANSITION_DURATION = 1200; // milliseconds

/**
 * Hook for rendering backgrounds to the DOM
 */
export function useBackgroundRenderer(backgroundData) {
  const blobRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    if (backgroundData.video) return;

    const element = document.getElementById('backgroundImage');
    if (!element) return;

    // Abort any pending image loads
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    const applyBackground = async () => {
      if (backgroundData.url) {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const animationsEnabled = localStorage.getItem('animations') !== 'false';
        const transitionEnabled = localStorage.getItem('animBackgroundTransition') !== 'false';

        if (prefersReducedMotion || !animationsEnabled || !transitionEnabled) {
          element.style.background = `url(${backgroundData.url})`;
          return;
        }

        const rawSpeed = Number(localStorage.getItem('animationSpeed'));
        const speedValue = Number.isFinite(rawSpeed) ? Math.min(2, Math.max(0.5, rawSpeed)) : 1;
        const speedScale = speedValue > 0 ? speedValue : 1;
        const transitionDurationMs = BASE_TRANSITION_DURATION / speedScale;
        const transitionDurationSec = transitionDurationMs / 1000;
        const transitionStyle = localStorage.getItem('animBackgroundTransitionStyle') || 'fade';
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

        // Create or get overlay element for smooth transitions
        let overlay = document.getElementById('backgroundOverlay');
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.id = 'backgroundOverlay';
          // Insert right after the background element
          element.parentNode.insertBefore(overlay, element.nextSibling);
        }

        // Set background color
        if (backgroundData.photoInfo?.colour) {
          element.style.backgroundColor = backgroundData.photoInfo.colour;
        }

        // Generate and show blur hash immediately on main element
        if (backgroundData.photoInfo?.blur_hash) {
          const blurHashUrl = generateBlurHashDataUrl(backgroundData.photoInfo.blur_hash, 64, 64);
          if (blurHashUrl) {
            element.style.backgroundImage = `url(${blurHashUrl})`;
          }
        }

        // Load the full image
        const blobUrl = await createBlobUrl(backgroundData.url);
        const finalUrl = blobUrl || backgroundData.url;

        if (blobUrl) {
          if (blobRef.current) {
            URL.revokeObjectURL(blobRef.current);
          }
          blobRef.current = blobUrl;
        }

        // Preload the image
        const img = new Image();
        img.src = finalUrl;

        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });

        // CRITICAL: Reset overlay to invisible FIRST
        overlay.style.transition = 'none';
        overlay.style.opacity = '0';
        overlay.style.backgroundImage = '';
        overlay.style.transform = startTransform;

        // Force a reflow to ensure opacity is actually 0
        void overlay.offsetHeight;

        // Now set the new image
        overlay.style.backgroundImage = `url(${finalUrl})`;

        // Force another reflow
        void overlay.offsetHeight;

        // Re-enable transition
        overlay.style.transition = transitionProps.join(', ');

        // Force another reflow before changing opacity
        void overlay.offsetHeight;

        // Now fade it in
        overlay.style.opacity = '1';
        overlay.style.transform = endTransform;

        // After fade completes, swap to main element and reset overlay
        setTimeout(() => {
          element.style.backgroundImage = `url(${finalUrl})`;
          overlay.style.opacity = '0';
          overlay.style.backgroundImage = '';
          overlay.style.transform = startTransform;
        }, transitionDurationMs + 100);
      } else if (backgroundData.style) {
        element.setAttribute('style', backgroundData.style);
      }
    };

    applyBackground();

    return () => {
      // Cleanup blob URL
      if (blobRef.current) {
        URL.revokeObjectURL(blobRef.current);
      }

      // Abort pending image loads
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Remove overlay element to prevent memory leak
      const overlay = document.getElementById('backgroundOverlay');
      if (overlay) {
        overlay.remove();
      }
    };
  }, [backgroundData.url, backgroundData.style, backgroundData.video, backgroundData.photoInfo]);
}

/**
 * Hook to get computed filter styles (legacy - for video backgrounds)
 */
export function useBackgroundFilters() {
  return useMemo(() => ({ WebkitFilter: getBackgroundFilterStyle() }), []);
}

/**
 * Hook to get computed overlay filter styles
 */
export function useBackgroundOverlayFilters() {
  return useMemo(() => getBackgroundOverlayStyle(), []);
}
