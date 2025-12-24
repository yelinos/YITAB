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

  const startResizing = useCallback((mouseDownEvent) => {
    mouseDownEvent.preventDefault();
    isResizing.current = true;
  }, []);

  const stopResizing = useCallback(() => {
    isResizing.current = false;
  }, []);

  const resize = useCallback(
    (mouseMoveEvent) => {
      if (isResizing.current) {
        // Calculate new width based on mouse position from the right edge of the screen
        const newWidth = document.body.clientWidth - mouseMoveEvent.clientX;
        if (newWidth >= MIN_WIDTH && newWidth <= MAX_WIDTH) {
          setWidth(newWidth);
        }
      }
    },
    []
  );

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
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
