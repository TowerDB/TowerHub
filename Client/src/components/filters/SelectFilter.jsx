import { MenuItem, TextField } from '@mui/material';

// A select of the options, led by one for no filter at all.
export function SelectFilter({ label, options, value, onChange }) {
  return (
    <TextField
      select
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      // The empty value of "All" would otherwise show a blank field.
      slotProps={{
        select: { displayEmpty: true, MenuProps: { disableScrollLock: true } },
        inputLabel: { shrink: true },
      }}
    >
      {
        [{ value: '', label: 'All' }, ...options].map((option) => (
          <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
        ))
      }
    </TextField>
  );
}
