import { TextField } from '@mui/material';

export function SearchFilter({ label, value, onChange }) {
  return (
    <TextField
      type="search"
      label={label}
      value={value}
      autoComplete="off"
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
