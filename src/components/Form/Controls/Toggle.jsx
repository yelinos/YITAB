import { Switch } from '@mui/material';

function Toggle({ label, labelledBy, ...props }) {
  return <Switch
    size="small"
    className="ui-toggle"
    {...props}
    slotProps={{ input: { 'aria-label': label, 'aria-labelledby': labelledBy } }}
  />;
}

export { Toggle as default, Toggle };
