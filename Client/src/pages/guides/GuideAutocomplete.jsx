import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { useArticleSection } from '../../utilities/hooks/useArticleSection';
import { useTheme } from '../../utilities/hooks/useTheme';

// A choice in a guide's header, needed even in a draft. Its `options` are `{ value, label }`s, and
// one can add a `description` to show under its label. `onChoose` runs when the choice changes.
export function GuideAutocomplete({ name, label, hint, options, onChoose }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { field, setValue } = useArticleSection(name, { hint });

  function choose(option) {
    setValue(option.value);
    onChoose();
  }

  return (
    <Autocomplete
      options={options}
      value={options.find((option) => option.value === field.value) ?? null}
      onChange={(event, option) => choose(option)}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, selected) => option.value === selected.value}
      renderOption={({ key, ...props }, option) => (
        <li key={key} {...props}>
          <Box>
            <Typography variant="body2">{option.label}</Typography>
            {
              option.description && (
                <Typography variant="caption" component="p" sx={styles.description}>
                  {option.description}
                </Typography>
              )
            }
          </Box>
        </li>
      )}
      disableClearable
      fullWidth
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={field.placeholder}
          inputRef={field.inputRef}
          required={field.required}
          error={field.error}
          helperText={field.helperText}
          slotProps={{
            ...params.slotProps,
            inputLabel: { ...params.slotProps.inputLabel, shrink: true },
          }}
        />
      )}
    />
  );
}

function getStyles(theme) {
  return {
    description: {
      color: theme.palette.text.secondary,
    },
  };
}
