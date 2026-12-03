import { useState, useCallback } from 'react';
import { initialBackground } from '../../../startup/model';

/**
 * Custom hook for managing background state
 */
export function useBackgroundState() {
  const [backgroundData, setBackgroundData] = useState(() => initialBackground()?.data || {
    url: '',
    style: '',
    type: '',
    video: false,
    photoInfo: {},
  });

  const updateBackground = useCallback((newData) => {
    setBackgroundData((prev) => {
      const next = { ...prev, ...newData };
      if ('photoInfo' in newData) {
        next.photoInfo = newData.photoInfo || {};
      } else {
        next.photoInfo = prev.photoInfo;
      }
      return next;
    });
  }, []);

  const resetBackground = useCallback(() => {
    setBackgroundData({
      url: '',
      style: '',
      type: '',
      video: false,
      photoInfo: {},
    });
  }, []);

  return {
    backgroundData,
    updateBackground,
    resetBackground,
  };
}
