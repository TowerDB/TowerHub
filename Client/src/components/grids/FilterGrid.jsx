import { Box, Button, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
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
  isLoading,
  loadingLabel = 'Loading results',
  children,
  ...resultsProps
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const Results = variants[variant];
  const results = items && (filters ? filters.apply(items) : items);

  return (
    <Box sx={styles.root}>
      <FilterGridControls
        count={results?.length}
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
                results={results}
                isLoading={isLoading}
                loadingLabel={loadingLabel}
                // A new values object means the filters changed, so paging starts over.
                resetKey={filters?.values}
              />
            )
      }
    </Box>
  );
}

function FilterGridControls({ count, isFiltered, onClear, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.controls}>
      <Box sx={styles.inputs}>{children}</Box>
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
    // room.
    inputs: {
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      [theme.breakpoints.up('sm')]: {
        'flexDirection': 'row',
        'flexWrap': 'wrap',
        '& > *': {
          flex: `1 1 ${theme.spacing(24)}`,
        },
      },
    },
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
      minHeight: theme.spacing(5.5),
      ml: 'auto',
    },
  };
}
