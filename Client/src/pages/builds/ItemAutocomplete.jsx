import { Autocomplete, TextField } from '@mui/material';
import { useMemo, useState } from 'react';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useDebouncedValue } from '../../utilities/hooks/useDebouncedValue';
import { ItemOption } from './ItemOption';

const debounceMilliseconds = 200;
const defaultMinimumCharacters = 3;

export function ItemAutocomplete({
  label,
  options,
  value,
  current,
  minimumCharacters = defaultMinimumCharacters,
  onChange,
}) {
  const { eternals } = useAppContext();
  const [inputValue, setInputValue] = useState('');
  const eternalNames = useMemo(
    () => new Map(eternals?.map((eternal) => [eternal.slug, eternal.name.toLowerCase()])),
    [eternals],
  );
  const query = useDebouncedValue(inputValue.trim().toLowerCase(), debounceMilliseconds);
  const chosen = options?.find((option) => option.slug === value);
  const isRemoved = Boolean(options && value && !chosen);
  const removedName = current?.name ?? value;
  // Memoized because Autocomplete resets the typed text whenever its value is a new object.
  const removed = useMemo(
    () => (isRemoved ? { slug: value, name: removedName } : null),
    [isRemoved, value, removedName],
  );
  const selected = chosen ?? removed;

  // An eternal's gear also turns up under the eternal's name.
  function filterOptions(available) {
    return query.length < minimumCharacters
      ? []
      : available.filter((option) => (
          option.name.toLowerCase().includes(query)
          || eternalNames.get(option.eternalSlug)?.includes(query)
        ));
  }

  return (
    <Autocomplete
      options={removed ? [removed, ...(options ?? [])] : (options ?? [])}
      value={selected ?? null}
      loading={!options}
      noOptionsText={
        query.length < minimumCharacters
          ? `Type at least ${minimumCharacters} characters`
          : 'No items found'
      }
      inputValue={inputValue}
      onInputChange={(_, text) => setInputValue(text)}
      onChange={(_, option) => onChange(option?.slug ?? '')}
      getOptionLabel={(option) => option.name}
      getOptionDisabled={(option) => option === removed}
      isOptionEqualToValue={(option, selection) => option.slug === selection.slug}
      filterOptions={filterOptions}
      renderOption={({ key, ...props }, option) => (
        <li key={key} {...props}>
          <ItemOption slug={option.slug} name={option.name} />
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          required
          error={isRemoved}
          helperText={isRemoved ? 'This item has been removed from the game. Choose another.' : undefined}
        />
      )}
      disableClearable
      forcePopupIcon={false}
      fullWidth
    />
  );
}
