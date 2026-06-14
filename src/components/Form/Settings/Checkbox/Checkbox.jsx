import { memo, useState, useCallback } from 'react';
import { Checkbox as CheckboxUI, FormControlLabel } from '@mui/material';

import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';
import { local as localStorage } from 'utils/storage';

const Checkbox = memo((props) => {
  const [checked, setChecked] = useState(localStorage.get(props.name) === 'true');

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
    <FormControlLabel
      control={
        <CheckboxUI
          name={props.name}
          color="primary"
          className="checkbox"
          checked={checked}
          onChange={handleChange}
          disabled={props.disabled || false}
        />
      }
      label={props.text}
    />
  );
});

Checkbox.displayName = 'Checkbox';

export { Checkbox as default, Checkbox };
