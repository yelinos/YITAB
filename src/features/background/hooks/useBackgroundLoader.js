import { useCallback, useEffect, useRef } from 'react';
import { getBackgroundData } from '../api/backgroundLoader';
import { logger } from 'utils/logger';
import { local as localStorage } from 'utils/storage';
import { initialBackground } from '../../../startup/model';

/**
 * Hook for loading and refreshing background data
 */
export function useBackgroundLoader(updateBackground, resetBackground) {
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);
  const initialRef = useRef(initialBackground());

  const loadBackground = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    try {
      if (initialRef.current) {
        const initial = initialRef.current;
        initialRef.current = null;
        if (initialBackground() === initial) {
          updateBackground(initial.data);
          localStorage.setObject('currentBackground', initial.data);
          if (initial.data.type === 'online') {
            const { consumePreparedOnlineBackground } = await import('../api/onlineBackground');
            await consumePreparedOnlineBackground(initial.data);
          }
          return;
        }
      }
      // Check for welcome tab first
      const welcomeTab = localStorage.get('welcomeTab');
      if (welcomeTab) {
        const welcomeImage = localStorage.getObject('welcomeImage');
        if (welcomeImage) {
          if (mountedRef.current && requestId === requestIdRef.current) {
            updateBackground(welcomeImage);
          }
          return;
        }
      }

      const data = await getBackgroundData();
      if (data && mountedRef.current && requestId === requestIdRef.current) {
        updateBackground(data);
      }
    } catch (error) {
      logger.error('Failed to load background:', error);
    }
  }, [updateBackground]);

  const refreshBackground = useCallback(() => {
    resetBackground();
    loadBackground();
  }, [loadBackground, resetBackground]);

  // Initial load - only run once on mount
  useEffect(() => {
    mountedRef.current = true;

    const changeMode = localStorage.get('backgroundchange');
    const hasStartTime = localStorage.get('backgroundStartTime');

    if (!hasStartTime || changeMode === 'refresh') {
      localStorage.set('backgroundStartTime', String(Date.now()));
    }

    loadBackground();

    return () => {
      mountedRef.current = false;
    };
  }, [loadBackground]);

  return { loadBackground, refreshBackground };
}
