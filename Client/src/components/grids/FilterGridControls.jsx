import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, Button, TextField, Typography } from '@mui/material';
import { Children } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { useVisibleFilters } from '../../utilities/hooks/useVisibleFilters';
import { SortToggle } from '../filters/SortToggle';

// The search, filters and sort above a list, with a count of the results and the way to clear them.
export function FilterGridControls({ search, sort, count, isFiltered, onClear, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { visible, hidden, isOpen, toggle } = useVisibleFilters(Children.toArray(children));
  const hiddenActiveCount = hidden.filter((child) => child.props.isActive).length;

  return (
    <Box sx={styles.controls}>
      <Box sx={styles.row}>
        {
          search && (
            <TextField
              type="search"
              label={search.label}
              value={search.value}
              autoComplete="off"
              onChange={(event) => search.onChange(event.target.value)}
              sx={styles.search}
            />
          )
        }
        {visible.map((child) => <FilterSlot key={child.key}>{child}</FilterSlot>)}
        {
          isOpen && (
            <Box sx={[styles.row, styles.more]}>
              {hidden.map((child) => <FilterSlot key={child.key}>{child}</FilterSlot>)}
            </Box>
          )
        }
        {sort && <Box sx={styles.sort}><SortToggle {...sort} /></Box>}
      </Box>
      <Box sx={styles.summary}>
        {
          hidden.length > 0 && (
            <Button
              aria-expanded={isOpen}
              endIcon={isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              onClick={toggle}
              sx={styles.toggle(isOpen)}
            >
              {isOpen ? 'Fewer filters' : 'More filters'}
              {!isOpen && hiddenActiveCount > 0 && ` (${hiddenActiveCount})`}
            </Button>
          )
        }
        {isFiltered && <Button onClick={onClear} sx={styles.clear}>Clear filters</Button>}
        {
          count !== undefined && (
            <Typography variant="body2" sx={styles.count}>
              {count} {count === 1 ? 'result' : 'results'}
            </Typography>
          )
        }
      </Box>
    </Box>
  );
}

function FilterSlot({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box sx={styles.filter}>{children}</Box>;
}

function getStyles(theme) {
  // What an input takes on wider screens: a share of the row, wrapping when it runs out.
  const share = `1 1 ${theme.spacing(24)}`;

  return {
    controls: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      [theme.breakpoints.up('sm')]: {
        gap: 2,
      },
    },
    // Stacked on phones. Wider screens put the inputs side by side, wrapping when they run out of
    // room.
    row: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      [theme.breakpoints.up('sm')]: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        rowGap: 3,
      },
    },
    search: {
      [theme.breakpoints.up('sm')]: {
        flex: share,
      },
    },
    filter: {
      display: 'flex',
      flexDirection: 'column',
      [theme.breakpoints.up('sm')]: {
        flex: share,
        maxWidth: theme.spacing(40),
      },
    },
    // Above the sort on phones. Wider screens give them their own rows below the inputs.
    more: {
      [theme.breakpoints.up('sm')]: {
        flex: '0 0 100%',
        order: 1,
      },
    },
    // Its own row on phones, and the last of the inputs on wider screens.
    sort: {
      [theme.breakpoints.up('sm')]: {
        flex: '0 0 auto',
        alignSelf: 'center',
      },
    },
    toggle: (isOpen) => ({
      flexShrink: 0,
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
      color: isOpen ? theme.palette.primary.main : theme.palette.text.secondary,
    }),
    // As tall as the clear button, so the results below don't shift when it comes and goes.
    summary: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
    count: {
      ml: 'auto',
      color: theme.palette.text.secondary,
    },
    clear: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
    },
  };
}
