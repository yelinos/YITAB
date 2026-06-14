/* global chrome, browser */
import { startTransition, useEffect, useRef, useState } from 'react';

const useIconsBookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    const fetchBookmarks = async () => {
      setIsLoading(true);
      setError(null);

      const runtime = globalThis.chrome?.runtime || globalThis.browser?.runtime;
      if (!runtime?.sendMessage) {
        if (!mountedRef.current) return;
        setError('浏览器 API 不可用');
        setIsLoading(false);
        return;
      }

      try {
        runtime.sendMessage({ type: 'getBookmarks' }, (response) => {
          if (!mountedRef.current) return;
          if (runtime.lastError) {
            setError(runtime.lastError.message);
            setIsLoading(false);
            return;
          }
          startTransition(() => {
            if (response?.success && response.bookmarks) {
              setBookmarks(response.bookmarks);
            } else {
              setError(response?.error || '获取书签失败');
            }
            setIsLoading(false);
          });
        });
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err.message);
        setIsLoading(false);
      }
    };

    fetchBookmarks();
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return { bookmarks, isLoading, error };
};

export { useIconsBookmarks as default, useIconsBookmarks };

