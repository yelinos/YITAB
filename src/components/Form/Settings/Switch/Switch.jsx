import { memo, useCallback } from 'react';
import { Switch as SwitchUI } from '@mui/material';

import { local as localStorage } from 'utils/storage';
import { useSetting } from 'hooks/useSetting';

const Switch = memo((props) => {
  const getInitialValue = () => {
    const stored = localStorage.get(props.name);
    if (stored === null) {
      // 如果没有存储值，使用默认值
      return props.defaultValue ?? false;
    }
    return stored === 'true';
  };

  const [checked, updateChecked] = useSetting(props.name, getInitialValue, {
    category: props.category,
    element: props.element,
    onChange: props.onChange,
  });

  const handleChange = useCallback(() => {
    updateChecked(!checked);
  }, [checked, updateChecked]);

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
