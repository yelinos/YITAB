import { memo, useCallback } from 'react';
import { Checkbox as CheckboxUI, FormControlLabel } from '@mui/material';

import { local as localStorage } from 'utils/storage';
import { useSetting } from 'hooks/useSetting';

const Checkbox = memo((props) => {
  const [checked, updateChecked] = useSetting(
    props.name,
    () => {
      const stored = localStorage.get(props.name);
      if (stored === null) {
        return Boolean(props.defaultValue);
      }
      return stored === 'true';
    },
    {
      category: props.category,
      element: props.element,
      onChange: props.onChange,
    },
  );

  const handleChange = useCallback(() => {
    updateChecked(!checked);
  }, [checked, updateChecked]);

  return (
    <FormControlLabel
      control={
        <CheckboxUI
          name={props.name}
          color="primary"
          className="checkbox ui-checkbox"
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
