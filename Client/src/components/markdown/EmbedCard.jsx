import { Autocomplete, Box, Stack, TextField, Typography, createFilterOptions } from '@mui/material';
import { useState } from 'react';
import { api } from '../../utilities/api/api';
import { getMechanicSlug } from '../../utilities/game/mechanics';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useApi } from '../../utilities/hooks/useApi';
import { useDebouncedValue } from '../../utilities/hooks/useDebouncedValue';
import { useTheme } from '../../utilities/hooks/useTheme';

const debounceMilliseconds = 250;
const minLength = 2;
const maxBuilds = 10;

// Chooses an item, mechanic, ability or build to embed. `onChange(kind, slug)` is told the kind.
export function EmbedCard({ onChange }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Typography variant="h4" component="h2" sx={styles.title}>
        Embed content
      </Typography>
      <Stack sx={styles.fields}>
        <ItemEmbedSearch onChange={(slug) => onChange('item', slug)} />
        <MechanicEmbedSearch onChange={(slug) => onChange('mechanic', slug)} />
        <AbilityEmbedSearch onChange={(slug) => onChange('ability', slug)} />
        <BuildEmbedSearch onChange={(slug) => onChange('build', slug)} />
      </Stack>
    </Box>
  );
}

// Matches an item's name or its eternal's, so "ravah" finds all of that eternal's items.
function ItemEmbedSearch({ onChange }) {
  const { items, eternals } = useAppContext();
  const [search, setSearch] = useState('');
  const filterOptions = createFilterOptions({
    stringify: (item) => {
      const eternal = eternals?.find((candidate) => candidate.slug === item.eternalSlug);
      return `${item.name} ${eternal?.name ?? ''}`;
    },
  });

  return (
    <Autocomplete
      options={items ?? []}
      filterOptions={filterOptions}
      getOptionLabel={(item) => item.name}
      getOptionKey={(item) => item.slug}
      value={null}
      inputValue={search}
      onInputChange={(event, text) => setSearch(text)}
      onChange={(event, item) => {
        if (item) {
          onChange(item.slug);
          setSearch('');
        }
      }}
      popupIcon={null}
      disableClearable
      blurOnSelect
      renderInput={(params) => <TextField {...params} label="Item" placeholder="Search..." />}
    />
  );
}

function MechanicEmbedSearch({ onChange }) {
  const { data: mechanics } = useApi(api.mechanics.list);
  const [search, setSearch] = useState('');

  return (
    <Autocomplete
      options={mechanics ?? []}
      getOptionLabel={(mechanic) => mechanic.name}
      getOptionKey={(mechanic) => mechanic.name}
      value={null}
      inputValue={search}
      onInputChange={(event, text) => setSearch(text)}
      onChange={(event, mechanic) => {
        if (mechanic) {
          onChange(getMechanicSlug(mechanic.name));
          setSearch('');
        }
      }}
      popupIcon={null}
      disableClearable
      blurOnSelect
      renderInput={(params) => <TextField {...params} label="Mechanic" placeholder="Search..." />}
    />
  );
}

// An eternal's core ability, found by its name or the eternal's. Its slug is the eternal's.
function AbilityEmbedSearch({ onChange }) {
  const { eternals } = useAppContext();
  const [search, setSearch] = useState('');
  const options = eternals?.filter((eternal) => eternal.ability) ?? [];

  return (
    <Autocomplete
      options={options}
      filterOptions={createFilterOptions({
        stringify: (eternal) => `${eternal.ability.name} ${eternal.name}`,
      })}
      getOptionLabel={(eternal) => `${eternal.ability.name} (${eternal.name})`}
      getOptionKey={(eternal) => eternal.slug}
      value={null}
      inputValue={search}
      onInputChange={(event, text) => setSearch(text)}
      onChange={(event, eternal) => {
        if (eternal) {
          onChange(eternal.slug);
          setSearch('');
        }
      }}
      popupIcon={null}
      disableClearable
      blurOnSelect
      renderInput={(params) => <TextField {...params} label="Ability" placeholder="Search..." />}
    />
  );
}

// Builds are searched on the server, once typing pauses.
function BuildEmbedSearch({ onChange }) {
  const [search, setSearch] = useState('');
  const query = useDebouncedValue(search.trim(), debounceMilliseconds);
  const { data, isLoading } = useApi(
    (signal) => (query.length < minLength
      ? Promise.resolve({ items: [] })
      : api.builds.list({ search: query, pageSize: maxBuilds }, signal)),
    query,
  );
  const isLongEnough = search.trim().length >= minLength;

  return (
    <Autocomplete
      options={data?.items ?? []}
      getOptionLabel={(build) => build.name}
      getOptionKey={(build) => build.slug}
      filterOptions={(options) => options}
      value={null}
      inputValue={search}
      onInputChange={(event, text) => setSearch(text)}
      onChange={(event, build) => {
        if (build) {
          onChange(build.slug);
          setSearch('');
        }
      }}
      loading={isLongEnough && (search.trim() !== query || isLoading)}
      loadingText="Searching…"
      noOptionsText={isLongEnough ? 'No results' : `Type at least ${minLength} characters`}
      popupIcon={null}
      disableClearable
      blurOnSelect
      renderInput={(params) => <TextField {...params} label="Build" placeholder="Search..." />}
    />
  );
}

function getStyles(theme) {
  return {
    root: {
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    title: {
      mb: 1,
      color: theme.palette.primary.main,
    },
    fields: {
      gap: 2,
    },
  };
}
