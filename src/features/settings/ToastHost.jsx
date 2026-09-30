import { memo, useEffect, useState } from 'react';
import { ToastContainer, cssTransition, toast } from 'react-toastify';
import EventBus from 'utils/eventbus';
import { EVENT } from 'config/events';
import { local as localStorage } from 'utils/storage';


const readToastDisplayTime = () => Number(localStorage.get('toastDisplayTime') || 2500);
const harmonyToastTransition = cssTransition({
  enter: 'harmony-toast-enter',
  exit: 'harmony-toast-exit',
  collapseDuration: 240,
});
const toastContainerStyle = {
  width: 'min(90vw, 240px)',
  // 桌面小组件编辑浮层 z-index 为 30000,Toast 需在其上方否则拖拽期间通知被遮挡
  zIndex: 40000,
};
const toastStyle = {
  minHeight: '34px',
  padding: '4px 10px',
  width: '100%',
};

function ToastHost() {
  const [toastDisplayTime, setToastDisplayTime] = useState(readToastDisplayTime);

  useEffect(() => {
    const refreshHandler = () => setToastDisplayTime(readToastDisplayTime());
    const toastHandler = ({ message, title, type = 'error' } = {}) => {
      const content = [title, message].filter(Boolean).join('：');
      if (!content) return;

      const notify = typeof toast[type] === 'function' ? toast[type] : toast;
      notify(content);
    };
    EventBus.on(EVENT.REFRESH, refreshHandler);
    EventBus.on(EVENT.TOGGLE, refreshHandler);
    EventBus.on(EVENT.TOAST, toastHandler);
    return () => {
      EventBus.off(EVENT.REFRESH, refreshHandler);
      EventBus.off(EVENT.TOGGLE, refreshHandler);
      EventBus.off(EVENT.TOAST, toastHandler);
    };
  }, []);

  return (
    <ToastContainer
      position="top-center"
      autoClose={toastDisplayTime}
      newestOnTop={true}
      closeOnClick
      pauseOnFocusLoss
      style={toastContainerStyle}
      toastStyle={toastStyle}
      closeButton={false}
      transition={harmonyToastTransition}
    />
  );
}

export default memo(ToastHost);
