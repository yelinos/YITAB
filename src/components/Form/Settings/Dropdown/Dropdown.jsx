import variables from 'config/variables';
import { ControlLabelContext } from 'components/Layout/Settings/Item/ControlLabelContext';
import { memo, useEffect, useState, useCallback, useRef, useContext } from 'react';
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
  const rowLabelId = useContext(ControlLabelContext);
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
    if (noSetting) {
      // 父组件重建选项数组不代表用户选择失效。
      setValue((previous) => items.some((item) => item?.value === previous) ? previous : resolveValue());
    } else {
      setValue(resolveValue());
    }
  }, [resolveValue, noSetting, items]);

  useEffect(() => {
    if (noSetting) return undefined;
    const handleRefresh = (refreshCategory) => {
      if (typeof refreshCategory !== 'undefined' && category && refreshCategory !== category) {
        return;
      }
      const nextValue = resolveValue();
      setValue((prev) => (prev === nextValue ? prev : nextValue));
    };

    EventBus.on(EVENT.REFRESH, handleRefresh);
    return () => EventBus.off(EVENT.REFRESH, handleRefresh);
  }, [category, resolveValue, noSetting]);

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
    <FormControl fullWidth className={`ui-select ${id}`}>
      {label ? <InputLabel id={id} component="span" shrink disableAnimation>{label}</InputLabel> : null}
      <Select
        labelId={label ? id : rowLabelId}
        SelectDisplayProps={{ 'aria-label': !label && !rowLabelId ? name : undefined }}
        id={name}
        value={value}
        onChange={onChange}
        MenuProps={{
          disableScrollLock: true,
          slotProps: { paper: { className: 'ui-select-menu' } },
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
