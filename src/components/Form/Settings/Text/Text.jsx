import variables from 'config/variables';
import { memo, useState, useCallback } from 'react';
import { toast } from 'react-toastify';
import { TextField } from '@mui/material';
import { MdRefresh } from 'react-icons/md';

import EventBus from 'utils/eventbus';
import { showReminderIfMissing } from 'utils/reminder';

const Text = memo((props) => {
  const {
    name,
    upperCaseFirst,
    element,
    category,
    onChange,
    default: defaultValue,
    textarea,
    title,
    customcss,
    placeholder,
  } = props;
  const [value, setValue] = useState(() => localStorage.getItem(name) || '');

  const handleChange = useCallback((e) => {
    let { value } = e.target;

    // Alex wanted font to work with montserrat and Montserrat, so I made it work
    if (upperCaseFirst === true) {
      value = value.charAt(0).toUpperCase() + value.slice(1);
    }

    localStorage.setItem(name, value);
    setValue(value);

    // Call parent onChange if provided
    if (onChange) {
      onChange(value);
    }

    if (showReminderIfMissing(element)) {
      return;
    }

    EventBus.emit('refresh', category);
  }, [name, upperCaseFirst, element, category, onChange]);

  const resetItem = useCallback(() => {
    handleChange({
      target: {
        value: defaultValue || '',
      },
    });
    toast(variables.getMessage('toasts.reset'));
  }, [handleChange, defaultValue]);

  return (
    <>
      {textarea === true ? (
        <TextField
          label={title}
          value={value}
          onChange={handleChange}
          varient="outlined"
          className={customcss ? 'customcss' : ''}
          multiline
          spellCheck={false}
          minRows={4}
          maxRows={10}
          InputLabelProps={{ shrink: true }}
        />
      ) : (
        <TextField
          label={title}
          value={value}
          onChange={handleChange}
          varient="outlined"
          InputLabelProps={{ shrink: true }}
          placeholder={placeholder || ''}
        />
      )}
      <span className="link" onClick={resetItem}>
        <MdRefresh />
        {variables.getMessage('modals.main.settings.buttons.reset')}
      </span>
    </>
  );
});

Text.displayName = 'Text';

export { Text as default, Text };
