import variables from 'config/variables';
import { memo, useEffect, useState, useCallback, useRef } from 'react';
import { InputLabel, MenuItem, FormControl, Select } from '@mui/material';

import EventBus from 'utils/eventbus';
import { EVENT } from 'config/events';
import { writeSetting } from 'utils/settings/write';
import { local as localStorage } from 'utils/storage';

const Dropdown = memo((props) => {
  const {
    name,
    items,
    defaultValue,
    label: labelProp,
    noSetting,
    name2,
    value2,
    onChange: onChangeProp,
    element,
    category,
  } = props;
  const resolveValue = useCallback(() => {
    const stored = localStorage.get(name);
    if (stored !== null) {
      return stored;
    }
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    return items[0]?.value;
  }, [defaultValue, items, name]);

  const [value, setValue] = useState(resolveValue);
  const dropdown = useRef();

  useEffect(() => {
    setValue(resolveValue());
  }, [resolveValue]);

  useEffect(() => {
    const handleRefresh = (refreshCategory) => {
      if (typeof refreshCategory !== 'undefined' && category && refreshCategory !== category) {
        return;
      }
      const nextValue = resolveValue();
      setValue((prev) => (prev === nextValue ? prev : nextValue));
    };

    EventBus.on(EVENT.REFRESH, handleRefresh);
    return () => EventBus.off(EVENT.REFRESH, handleRefresh);
  }, [category, resolveValue]);

  const onChange = useCallback((event) => {
    const newValue = event.target.value;

    if (newValue === variables.getMessage('modals.main.loading')) {
      return;
    }

    setValue(newValue);

    if (!noSetting) {
      if (name2 !== undefined && name2 !== null) {
        localStorage.set(name2, value2);
      }
      writeSetting(name, newValue, { category, element, onChange: onChangeProp });
    } else if (onChangeProp) {
      onChangeProp(newValue);
    }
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
        MenuProps={{
          disableScrollLock: true,
        }}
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
