import variables from 'config/variables';
import { memo, useState, useCallback } from 'react';
import {
  Radio as RadioUI,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
} from '@mui/material';

import EventBus from 'utils/eventbus';
import { translations } from 'lib/translations';
import { showReminderIfMissing } from 'utils/reminder';

const Radio = memo((props) => {
  const { name, onChange: onChangeProp, element, category, title, options, smallTitle } = props;
  const [value, setValue] = useState(() => localStorage.getItem(name));

  const handleChange = useCallback(async (event) => {
    const newValue = event.target.value;

    if (newValue === 'loading') {
      return;
    }

    if (name === 'language') {
      // old tab name
      if (localStorage.getItem('tabName') === variables.getMessage('tabname')) {
        localStorage.setItem('tabName', translations[newValue.replace('-', '_')].tabname);
      }
    }

    localStorage.setItem(name, newValue);
    setValue(newValue);

    if (onChangeProp) {
      onChangeProp(newValue);
    }

    if (showReminderIfMissing(element)) {
      return;
    }

    EventBus.emit('refresh', category);
  }, [name, onChangeProp, element, category]);

  return (
    <FormControl component="fieldset">
      <FormLabel
        className={smallTitle ? 'radio-title-small' : 'radio-title'}
        component="legend"
      >
        {title}
      </FormLabel>
      <RadioGroup
        aria-label={name}
        name={name}
        onChange={handleChange}
        value={value}
      >
        {options.map((option) => (
          <FormControlLabel
            value={option.value}
            control={<RadioUI />}
            label={option.name}
            key={option.name}
          />
        ))}
      </RadioGroup>
    </FormControl>
  );
});

Radio.displayName = 'Radio';

export { Radio as default, Radio };
