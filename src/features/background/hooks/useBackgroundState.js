import { startTransition, useState, useCallback } from 'react';

/**
 * Custom hook for managing background state
 */
export function useBackgroundState() {
  const [backgroundData, setBackgroundData] = useState({
    url: '',
    style: '',
    type: '',
    video: false,
    photoInfo: {},
  });

  const updateBackground = useCallback((newData) => {
    startTransition(() => {
      setBackgroundData((prev) => {
        const next = { ...prev, ...newData };
        if ('photoInfo' in newData) {
          next.photoInfo = newData.photoInfo || {};
        } else {
          next.photoInfo = prev.photoInfo;
        }
        return next;
      });
    });
  }, []);

  const resetBackground = useCallback(() => {
    startTransition(() => {
      setBackgroundData({
        url: '',
        style: '',
        type: '',
        video: false,
        photoInfo: {},
      });
    });
  }, []);

  return {
    backgroundData,
    updateBackground,
    resetBackground,
  };
}
