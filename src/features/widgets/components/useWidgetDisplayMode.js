import { useEffect, useRef, useState } from 'react';

const resolveSize = (element) => {
  if (!element) {
    return { width: 0, height: 0 };
  }
  return {
    width: Math.round(element.clientWidth || 0),
    height: Math.round(element.clientHeight || 0),
  };
};

const defaultResolveMode = ({ width, height }) => {
  if (width < 240 || height < 124) return 'compact';
  if (width < 360 || height < 180) return 'medium';
  return 'large';
};

export const useWidgetDisplayMode = (resolveMode = defaultResolveMode) => {
  const elementRef = useRef(null);
  const [display, setDisplay] = useState(() => ({
    width: 0,
    height: 0,
    mode: defaultResolveMode({ width: 0, height: 0 }),
  }));

  useEffect(() => {
    const element = elementRef.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const update = () => {
      const nextSize = resolveSize(element);
      setDisplay({
        ...nextSize,
        mode: resolveMode(nextSize),
      });
    };

    update();

    const observer = new ResizeObserver(() => {
      update();
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, [resolveMode]);

  return [elementRef, display];
};

export default useWidgetDisplayMode;
