import { MenuItem, TextField } from '@mui/material';

export function SelectFilter({ label, options, value, onChange }) {
  return (
    <TextField
      select
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      // An empty value, such as one meaning "All", would otherwise show a blank field.
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      {
        options.map((option) => (
          <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
        ))
      }
    </TextField>
  );
}
