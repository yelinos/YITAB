import { memo, useState, useRef, useEffect, useCallback } from 'react';
import './scss/index.scss';
import ModalTopBar from './components/ModalTopBar';
import Settings from '../../../features/misc/views/Settings';

const MIN_WIDTH = 500;
const MAX_WIDTH = 900;

function MainModal({ modalClose }) {
  // Initial width
  const [width, setWidth] = useState(600);
  const isResizing = useRef(false);
  const resizeRafRef = useRef(null);
  const pendingWidthRef = useRef(600);

  const resize = useCallback(
    (mouseMoveEvent) => {
      if (!isResizing.current) {
        return;
      }

      // Calculate new width based on mouse position from the right edge of the screen
      const newWidth = document.body.clientWidth - mouseMoveEvent.clientX;
      if (newWidth < MIN_WIDTH || newWidth > MAX_WIDTH) {
        return;
      }
      if (pendingWidthRef.current === newWidth) {
        return;
      }

      pendingWidthRef.current = newWidth;
      if (resizeRafRef.current) {
        return;
      }

      resizeRafRef.current = requestAnimationFrame(() => {
        resizeRafRef.current = null;
        setWidth(pendingWidthRef.current);
      });
    },
    []
  );

  const stopResizing = useCallback(() => {
    if (!isResizing.current) {
      return;
    }
    isResizing.current = false;
    window.removeEventListener('mousemove', resize);
    window.removeEventListener('mouseup', stopResizing);
  }, [resize]);

  const startResizing = useCallback(
    (mouseDownEvent) => {
      mouseDownEvent.preventDefault();
      if (isResizing.current) {
        return;
      }
      isResizing.current = true;
      window.addEventListener('mousemove', resize);
      window.addEventListener('mouseup', stopResizing);
    },
    [resize, stopResizing]
  );

  useEffect(() => {
    const handleCustomResize = (e) => {
      if (e.detail && typeof e.detail.width === 'number') {
        setWidth(e.detail.width);
      }
    };
    window.addEventListener('YITAB_RESIZE_MODAL', handleCustomResize);
    return () => window.removeEventListener('YITAB_RESIZE_MODAL', handleCustomResize);
  }, []);

  useEffect(() => {
    pendingWidthRef.current = width;
  }, [width]);

  useEffect(() => {
    return () => {
      isResizing.current = false;
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
      if (resizeRafRef.current) {
        cancelAnimationFrame(resizeRafRef.current);
        resizeRafRef.current = null;
      }
    };
  }, [resize, stopResizing]);

  return (
    <div className="frame">
      <div
        className="resize-handle"
        onMouseDown={startResizing}
        aria-hidden="true"
      />
      <div className="modal-content-wrapper" style={{ width: `${width}px` }}>
        <ModalTopBar onClose={modalClose} />
        <Settings />
      </div>
    </div>
  );
}

export default memo(MainModal);
