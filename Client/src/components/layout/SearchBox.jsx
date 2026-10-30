import SearchIcon from '@mui/icons-material/Search';
import { Autocomplete, Box, InputAdornment, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { getEternalIcon, getItemIcon } from '../../utilities/game/gameArt';
import { useApi } from '../../utilities/hooks/useApi';
import { useDebouncedValue } from '../../utilities/hooks/useDebouncedValue';
import { useTheme } from '../../utilities/hooks/useTheme';
import { api } from '../../utilities/api/api';
import { IconTile } from '../items/IconTile';

const debounceMilliseconds = 250;
const minLength = 3;
const visibleRows = 5;
// In theme spacing units.
const rowHeight = 5;
const listPadding = 1;

// The header's search: eternals, items, guides, builds and news by name. The request waits until
// typing pauses.
export function SearchBox({ inputRef, showShortcut = false, sx }) {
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
      id="header-search"
      options={data ?? []}
      value={null}
      inputValue={text}
      onInputChange={handleInputChange}
      onChange={handleChange}
      filterOptions={(options) => options}
      // The end adornment below replaces the popup icon, so its space isn't kept for it.
      forcePopupIcon={false}
      getOptionLabel={(option) => option.name}
      getOptionKey={getKey}
      loading={isWaiting}
      loadingText="Searching…"
      noOptionsText={text.trim().length < minLength ? `Type at least ${minLength} characters` : 'No results'}
      blurOnSelect
      sx={[styles.root, sx]}
      slotProps={{ paper: { sx: styles.paper }, listbox: { sx: styles.listbox } }}
      renderInput={(params) => (
        <TextField
          {...params}
          inputRef={inputRef}
          size="small"
          placeholder="Search guides, builds, Eternals..."
          slotProps={{
            ...params.slotProps,
            htmlInput: { ...params.slotProps.htmlInput, 'aria-label': 'Search' },
            input: {
              ...params.slotProps.input,
              endAdornment: showShortcut
                ? (
                    <InputAdornment position="end">
                      <Box
                        component="kbd"
                        aria-label="Press / to focus search"
                        title="Press / to focus search"
                        sx={styles.shortcut}
                      >
                        /
                      </Box>
                    </InputAdornment>
                  )
                : null,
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
          <IconTile
            src={getIcon(option)}
            aspectRatio="1 / 1"
            size={4}
            isPortrait={option.kind !== 'Item'}
            isEager
          />
          <Typography variant="body1" noWrap sx={styles.name}>{option.name}</Typography>
          <Typography variant="caption" sx={styles.kind}>{option.kind}</Typography>
        </Box>
      )}
    />
  );
}

function getKey(result) {
  return `${result.kind}:${result.id ?? result.slug}`;
}

function getPath(result) {
  switch (result.kind) {
    case 'Eternal':
      return `/eternals/${result.slug}`;
    case 'Item':
      return `/items/${result.slug}`;
    case 'Build':
      return `/builds/${result.id}`;
    case 'News':
      return `/news/${result.slug}`;
    default:
      return `/guides/${result.id}`;
  }
}

// A guide shows its eternal's thumbnail. A general guide, a build and a news article have no icon.
function getIcon(result) {
  if (!result.slug || result.kind === 'News') {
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
    shortcut: {
      display: { xs: 'none', lg: 'inline-flex' },
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: theme.spacing(2.75),
      minHeight: theme.spacing(2.75),
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.sm,
      color: theme.palette.text.secondary,
      fontFamily: theme.tokens.fonts.mono,
      fontSize: theme.typography.caption.fontSize,
      lineHeight: 1,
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
