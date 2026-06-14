import { memo, useState, useCallback } from 'react';
import { Switch as SwitchUI } from '@mui/material';

import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';
import { local as localStorage } from 'utils/storage';

const Switch = memo((props) => {
  const getInitialValue = () => {
    const stored = localStorage.get(props.name);
    if (stored === null) {
      // 如果没有存储值，使用默认值
      return props.defaultValue ?? false;
    }
    return stored === 'true';
  };

  const [checked, setChecked] = useState(getInitialValue);

  const handleChange = useCallback(() => {
    const value = !checked;
    localStorage.set(props.name, value);
    setChecked(value);

    if (props.onChange) {
      props.onChange(value);
    }

    if (showReminderIfMissing(props.element)) {
      return;
    }

    EventBus.emitBuffered('refresh', props.category);
  }, [checked, props]);

  return (
    <div className="switch-container">
      {props.text && <span className="switch-label">{props.text}</span>}
      <SwitchUI
        name={props.name}
        checked={checked}
        onChange={handleChange}
        disabled={props.disabled || false}
        size="small"
      />
    </div>
  );
});

Switch.displayName = 'Switch';

export { Switch as default, Switch };
