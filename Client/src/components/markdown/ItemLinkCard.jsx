import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ItemLinkCard({ onChange }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { items } = useAppContext();
  const [search, setSearch] = useState('');

  return (
    <Box sx={styles.root}>
      <Typography variant="h4" component="h2" sx={styles.title}>
        Link an item
      </Typography>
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
        renderInput={(params) => <TextField {...params} placeholder="Search..." />}
      />
    </Box>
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
  };
}
