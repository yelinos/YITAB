/* global chrome, browser */
import { startTransition, useEffect, useState } from 'react';

const useIconsBookmarks = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBookmarks = async () => {
      setIsLoading(true);
      setError(null);

      const runtime = globalThis.chrome?.runtime || globalThis.browser?.runtime;
      if (!runtime?.sendMessage) {
        setError('浏览器 API 不可用');
        setIsLoading(false);
        return;
      }

      try {
        runtime.sendMessage({ type: 'getBookmarks' }, (response) => {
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
        setError(err.message);
        setIsLoading(false);
      }
    };

    fetchBookmarks();
  }, []);

  return { bookmarks, isLoading, error };
};

export { useIconsBookmarks as default, useIconsBookmarks };

