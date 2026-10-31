import { Autocomplete, Box, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { api } from '../../utilities/api/api';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useApi } from '../../utilities/hooks/useApi';
import { useDebouncedValue } from '../../utilities/hooks/useDebouncedValue';
import { useTheme } from '../../utilities/hooks/useTheme';

const debounceMilliseconds = 250;
const minLength = 2;
const maxBuilds = 10;

// Chooses an item or a build to embed. `onChange(kind, slug)` is told the kind, item or build.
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
        <BuildEmbedSearch onChange={(slug) => onChange('build', slug)} />
      </Stack>
    </Box>
  );
}

function ItemEmbedSearch({ onChange }) {
  const { items } = useAppContext();
  const [search, setSearch] = useState('');

  return (
    <Autocomplete
      options={items ?? []}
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
