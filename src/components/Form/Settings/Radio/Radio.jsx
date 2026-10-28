import { memo, useCallback } from 'react';
import {
  Radio as RadioUI,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
} from '@mui/material';

import { local as localStorage } from 'utils/storage';
import { useSetting } from 'hooks/useSetting';

const Radio = memo((props) => {
  const { name, element, category, title, options, smallTitle } = props;
  const [value, updateValue] = useSetting(name, () => localStorage.get(name), {
    category,
    element,
    onChange: props.onChange,
  });

  const handleChange = useCallback((event) => {
    const newValue = event.target.value;

    if (newValue === 'loading') {
      return;
    }

    updateValue(newValue);
  }, [updateValue]);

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
            control={<RadioUI className="ui-radio" />}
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
