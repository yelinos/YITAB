import { memo, useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import EventBus from 'utils/eventbus';

import 'react-toastify/dist/ReactToastify.css';

const readToastDisplayTime = () => Number(localStorage.getItem('toastDisplayTime') || 2500);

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
    />
  );
}

export default memo(ToastHost);

