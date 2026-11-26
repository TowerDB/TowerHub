import { Autocomplete, TextField } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MultiSelectFilter({ label, options, getOptionLabel, value, onChange }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Autocomplete
      multiple
      disableCloseOnSelect
      sx={styles.root}
      options={options}
      getOptionLabel={getOptionLabel}
      value={value}
      onChange={(event, selected) => onChange(selected)}
      renderInput={
        (params) => (
          <TextField
            {...params}
            label={label}
            slotProps={{
              ...params.slotProps,
              inputLabel: { ...params.slotProps?.inputLabel, shrink: true },
              input: { ...params.slotProps.input, endAdornment: null },
            }}
          />
        )
      }
    />
  );
}

function getStyles(theme) {
  return {
    // Chips scroll sideways inside the field rather than wrapping and making it taller.
    root: {
      '& .MuiAutocomplete-inputRoot': {
        flexWrap: 'nowrap',
        overflowX: 'auto',
      },
      '& .MuiAutocomplete-tag': {
        flexShrink: 0,
      },
      '& .MuiAutocomplete-input': {
        minWidth: theme.spacing(8),
      },
    },
  };
}
