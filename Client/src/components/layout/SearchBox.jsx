import SearchIcon from '@mui/icons-material/Search';
import { Autocomplete, Box, InputAdornment, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { getEternalIcon, getItemIcon } from '../../utilities/gameArt';
import { useApi } from '../../utilities/hooks/useApi';
import { useDebouncedValue } from '../../utilities/hooks/useDebouncedValue';
import { useTheme } from '../../utilities/hooks/useTheme';
import { api } from '../../utilities/api';
import { IconTile } from '../IconTile';

const debounceMilliseconds = 300;
const minLength = 2;
const visibleRows = 5;
// In theme spacing units.
const rowHeight = 5;
const listPadding = 1;

// The header's search: eternals, items and guides by name. The request waits until typing pauses.
export function SearchBox() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), debounceMilliseconds);
  const { data, isLoading } = useApi(
    (signal) => (query.length < minLength ? Promise.resolve([]) : api.game.search(query, signal)),
    query,
  );
  const isWaiting = text.trim() !== query || isLoading;

  // MUI resets the text to the selected option's label, but a selection here clears it instead.
  function handleInputChange(_, value, reason) {
    if (reason !== 'reset') {
      setText(value);
    }
  }

  function handleChange(_, result) {
    if (result) {
      setText('');
      navigate(getPath(result));
    }
  }

  return (
    <Autocomplete
      options={data ?? []}
      value={null}
      inputValue={text}
      onInputChange={handleInputChange}
      onChange={handleChange}
      filterOptions={(options) => options}
      getOptionLabel={(option) => option.name}
      getOptionKey={getKey}
      loading={isWaiting}
      loadingText="Searching…"
      noOptionsText={text.trim().length < minLength ? 'Type at least 2 characters' : 'No results'}
      blurOnSelect
      sx={styles.root}
      slotProps={{ paper: { sx: styles.paper }, listbox: { sx: styles.listbox } }}
      renderInput={(params) => (
        <TextField
          {...params}
          size="small"
          placeholder="Search"
          slotProps={{
            ...params.slotProps,
            htmlInput: { ...params.slotProps.htmlInput, 'aria-label': 'Search' },
            input: {
              ...params.slotProps.input,
              endAdornment: null,
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      )}
      renderOption={({ key, ...props }, option) => (
        <Box component="li" key={key} {...props} sx={styles.option}>
          <IconTile src={getIcon(option)} aspectRatio="1 / 1" size={4} isEager />
          <Typography variant="body1" noWrap sx={styles.name}>{option.name}</Typography>
          <Typography variant="caption" sx={styles.kind}>{option.kind}</Typography>
        </Box>
      )}
    />
  );
}

function getKey(result) {
  return `${result.kind}:${result.guideId ?? result.slug}`;
}

function getPath(result) {
  switch (result.kind) {
    case 'Eternal':
      return `/eternals/${result.slug}`;
    case 'Item':
      return `/items/${result.slug}`;
    default:
      return `/guides/${result.guideId}`;
  }
}

// A guide shows its eternal's thumbnail, and a general guide has no icon.
function getIcon(result) {
  if (!result.slug) {
    return undefined;
  }

  return result.kind === 'Item' ? getItemIcon(result.slug) : getEternalIcon(result.slug);
}

function getStyles(theme) {
  return {
    root: {
      'flex': 1,
      'minWidth': 0,
      'maxWidth': theme.spacing(50),
      '& .MuiInputBase-root.MuiInputBase-sizeSmall': {
        height: theme.spacing(4.5),
        py: 0,
      },
    },
    paper: {
      mt: 1,
      mb: 1,
    },
    // Five rows and the list's own padding, then it scrolls.
    listbox: {
      boxSizing: 'border-box',
      maxHeight: theme.spacing(rowHeight * visibleRows + listPadding * 2),
      py: listPadding,
    },
    option: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      minHeight: theme.spacing(rowHeight),
      py: 0.5,
    },
    name: {
      flex: 1,
      minWidth: 0,
    },
    kind: {
      flexShrink: 0,
      marginLeft: 'auto',
      color: theme.palette.text.secondary,
      textAlign: 'right',
    },
  };
}
