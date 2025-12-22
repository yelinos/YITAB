import variables from 'config/variables';
import { memo, useState, useCallback, useRef } from 'react';
import { InputLabel, MenuItem, FormControl, Select } from '@mui/material';

import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';

const Dropdown = memo((props) => {
  const {
    name,
    items,
    label: labelProp,
    noSetting,
    name2,
    value2,
    onChange: onChangeProp,
    element,
    category,
  } = props;
  const [value, setValue] = useState(() => localStorage.getItem(name) || items[0].value);
  const dropdown = useRef();

  const onChange = useCallback((event) => {
    const newValue = event.target.value;

    if (newValue === variables.getMessage('modals.main.loading')) {
      return;
    }

    setValue(newValue);

    if (!noSetting) {
      localStorage.setItem(name, newValue);
      localStorage.setItem(name2, value2);
    }

    if (onChangeProp) {
      onChangeProp(newValue);
    }

    if (showReminderIfMissing(element)) {
      return;
    }

    EventBus.emit('refresh', category);
  }, [name, name2, value2, noSetting, onChangeProp, element, category]);

  const id = 'dropdown' + name;
  const label = labelProp || '';

  return (
    <FormControl fullWidth className={id}>
      <InputLabel id={id}>{label}</InputLabel>
      <Select
        labelId={id}
        id={name}
        value={value}
        label={label}
        onChange={onChange}
        ref={dropdown}
        key={id}
      >
        {items.map((item) =>
          item !== null ? (
            <MenuItem key={id + item.value} value={item.value}>
              {item.text}
            </MenuItem>
          ) : null,
        )}
      </Select>
    </FormControl>
  );
});

Dropdown.displayName = 'Dropdown';

export { Dropdown as default, Dropdown };
