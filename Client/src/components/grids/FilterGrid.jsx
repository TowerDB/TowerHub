import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Box, Button, TextField, Typography } from '@mui/material';
import { Children, useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';
import { SortToggle } from '../filters/SortToggle';
import { CardResults } from './CardResults';
import { ListResults } from './ListResults';

const variants = {
  card: CardResults,
  list: ListResults,
};

export function FilterGrid({
  variant = 'card',
  items,
  filters,
  search,
  sort,
  isLoading,
  loadingLabel = 'Loading results',
  children,
  ...resultsProps
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const Results = variants[variant];
  // Filters with a source are applied on the server, which sends the results a page at a time.
  const pages = filters?.pages;
  const results = pages ? pages.results : items && (filters ? filters.apply(items) : items);

  return (
    <Box sx={styles.root}>
      <FilterGridControls
        search={search}
        sort={sort}
        count={pages ? pages.total : results?.length}
        isFiltered={filters?.isFiltered}
        onClear={filters?.reset}
      >
        {children}
      </FilterGridControls>
      {
        results?.length === 0
          ? (
              <Typography sx={styles.empty}>
                {filters?.isFiltered ? 'Nothing matches these filters.' : 'Nothing here yet.'}
              </Typography>
            )
          : (
              <Results
                {...resultsProps}
                pageSize={pages?.pageSize ?? resultsProps.pageSize}
                results={results}
                pages={pages}
                isLoading={pages ? pages.isLoading && !results : isLoading}
                loadingLabel={loadingLabel}
                // A new values object means the filters changed, so paging starts over.
                resetKey={filters?.values}
              />
            )
      }
    </Box>
  );
}

function FilterGridControls({ search, sort, count, isFiltered, onClear, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const [isOpen, setIsOpen] = useState(false);
  const hasFilters = Children.toArray(children).length > 0;

  return (
    <Box sx={styles.controls}>
      <Box sx={styles.inputs}>
        <Box sx={styles.topRow}>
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
          {
            hasFilters && (
              <Button
                aria-expanded={isOpen}
                endIcon={isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                onClick={() => setIsOpen(!isOpen)}
                sx={styles.toggle(isOpen)}
              >
                Filters
              </Button>
            )
          }
        </Box>
        {
          Children.toArray(children).map((child) => (
            <Box key={child.key} sx={styles.filter(isOpen || Boolean(child.props.isActive))}>
              {child}
            </Box>
          ))
        }
        {
          sort && (
            <Box sx={styles.sort}>
              <SortToggle options={sort.options} value={sort.value} onChange={sort.onChange} />
            </Box>
          )
        }
      </Box>
      <Box sx={styles.summary}>
        {
          count !== undefined && (
            <Typography variant="body2" sx={styles.count}>
              {count} {count === 1 ? 'result' : 'results'}
            </Typography>
          )
        }
        {isFiltered && <Button onClick={onClear} sx={styles.clear}>Clear filters</Button>}
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 2, md: 3 },
    },
    empty: {
      py: 6,
      color: theme.palette.text.secondary,
      textAlign: 'center',
    },
    controls: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    // Stacked on phones. Wider screens put the inputs side by side, wrapping when they run out of
    // room, so the two wrappers inside drop out of the layout.
    inputs: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      [theme.breakpoints.up('sm')]: {
        flexDirection: 'row',
        flexWrap: 'wrap',
      },
    },
    // Its own row on phones, and the first of the inputs on wider screens.
    sort: {
      [theme.breakpoints.up('sm')]: {
        flex: '0 0 auto',
        alignSelf: 'center',
      },
    },
    topRow: {
      display: 'flex',
      gap: 1,
      [theme.breakpoints.up('sm')]: {
        display: 'contents',
      },
    },
    search: {
      flex: 1,
      [theme.breakpoints.up('sm')]: {
        flex: `1 1 ${theme.spacing(24)}`,
      },
    },
    toggle: (isOpen) => ({
      flexShrink: 0,
      minWidth: theme.spacing(5.5),
      minHeight: theme.spacing(7),
      color: isOpen ? theme.palette.primary.main : theme.palette.text.secondary,
      [theme.breakpoints.up('sm')]: {
        display: 'none',
      },
    }),
    filter: (isShown) => ({
      display: isShown ? 'flex' : 'none',
      flexDirection: 'column',
      [theme.breakpoints.up('sm')]: {
        display: 'flex',
        flex: `1 1 ${theme.spacing(24)}`,
      },
    }),
    // As tall as the clear button, so the results below don't shift when it comes and goes.
    summary: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      minHeight: theme.spacing(2.5),
    },
    count: {
      color: theme.palette.text.secondary,
    },
    clear: {
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
      ml: 'auto',
    },
  };
}
