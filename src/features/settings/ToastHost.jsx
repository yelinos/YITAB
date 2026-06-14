import { memo, useEffect, useState } from 'react';
import { ToastContainer, cssTransition } from 'react-toastify';
import EventBus from 'utils/eventbus';
import { local as localStorage } from 'utils/storage';


const readToastDisplayTime = () => Number(localStorage.get('toastDisplayTime') || 2500);
const harmonyToastTransition = cssTransition({
  enter: 'harmony-toast-enter',
  exit: 'harmony-toast-exit',
  collapseDuration: 240,
});
const toastContainerStyle = {
  width: 'min(90vw, 240px)',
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
    EventBus.on('refresh', refreshHandler);
    EventBus.on('toggle', refreshHandler);
    return () => {
      EventBus.off('refresh', refreshHandler);
      EventBus.off('toggle', refreshHandler);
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
