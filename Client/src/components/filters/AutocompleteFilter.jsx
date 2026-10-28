import { Autocomplete, TextField } from '@mui/material';
import { useState } from 'react';
import { useApi } from '../../utilities/hooks/useApi';
import { useDebouncedValue } from '../../utilities/hooks/useDebouncedValue';

const debounceMilliseconds = 250;
const minLength = 3;

// Options found by search(text, signal), which resolves to strings, once typing pauses. The value
// is the option chosen, or '' for none.
export function AutocompleteFilter({ label, value, onChange, search }) {
  const [text, setText] = useState(value);
  const query = useDebouncedValue(text.trim(), debounceMilliseconds);
  const { data, isLoading } = useApi(
    (signal) => (query.length < minLength ? Promise.resolve([]) : search(query, signal)),
    query,
  );
  const suggestions = data ?? [];
  const isLongEnough = text.trim().length >= minLength;

  return (
    <Autocomplete
      // The value is kept among the options when the search doesn't find it, which MUI expects.
      options={value && !suggestions.includes(value) ? [value, ...suggestions] : suggestions}
      filterOptions={() => suggestions}
      value={value || null}
      inputValue={text}
      onInputChange={(_, next) => setText(next)}
      onChange={(_, option) => onChange(option ?? '')}
      loading={isLongEnough && (text.trim() !== query || isLoading)}
      loadingText="Searching…"
      noOptionsText={isLongEnough ? 'No results' : `Type at least ${minLength} characters`}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder="All"
          slotProps={{
            ...params.slotProps,
            inputLabel: { ...params.slotProps?.inputLabel, shrink: true },
          }}
        />
      )}
    />
  );
}
