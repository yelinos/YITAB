import { memo, useState, useCallback } from 'react';
import { Switch as SwitchUI, FormControlLabel } from '@mui/material';

import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';

const Switch = memo((props) => {
  const [checked, setChecked] = useState(localStorage.getItem(props.name) === 'true');

  const handleChange = useCallback(() => {
    const value = !checked;
    localStorage.setItem(props.name, value);
    setChecked(value);

    if (props.onChange) {
      props.onChange(value);
    }

    if (showReminderIfMissing(props.element)) {
      return;
    }

    EventBus.emit('refresh', props.category);
  }, [checked, props]);

  return (
    <FormControlLabel
      control={
        <SwitchUI
          name={props.name}
          color="primary"
          checked={checked}
          onChange={handleChange}
        />
      }
      label={props.header ? '' : props.text}
      labelPlacement="start"
    />
  );
});

Switch.displayName = 'Switch';

export { Switch as default, Switch };
