import { memo, useCallback, useContext } from 'react';
import Toggle from 'components/Form/Controls/Toggle';
import { ControlLabelContext } from 'components/Layout/Settings/Item/ControlLabelContext';

import { local as localStorage } from 'utils/storage';
import { useSetting } from 'hooks/useSetting';

const Switch = memo((props) => {
  const labelledBy = useContext(ControlLabelContext);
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
      <Toggle
        name={props.name}
        label={props.text || props['aria-label']}
        labelledBy={props.text ? undefined : labelledBy}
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
