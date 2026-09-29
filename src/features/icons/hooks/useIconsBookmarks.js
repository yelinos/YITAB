import { startTransition, useEffect, useRef, useState } from 'react';

import { RUNTIME_MESSAGE, sendRuntimeMessage } from 'lib/extensionApi';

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

      try {
        const response = await sendRuntimeMessage({ type: RUNTIME_MESSAGE.GET_BOOKMARKS });
        if (!mountedRef.current) return;

        // null 表示非扩展环境,runtime API 不可用
        if (response === null) {
          setError('浏览器 API 不可用');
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
