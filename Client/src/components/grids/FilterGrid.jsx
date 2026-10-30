import { Box, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { CardResults, CardSkeleton } from './CardResults';
import { FilterGridControls } from './FilterGridControls';
import { ListResults, ListSkeleton } from './ListResults';

const variants = {
  card: { Results: CardResults, Skeleton: CardSkeleton },
  list: { Results: ListResults, Skeleton: ListSkeleton },
};

// `filters` is from useFilters, which loads the results from the server a page at a time. `display`
// holds what the variant needs to draw a result: getKey, getCard and kind for cards, getKey,
// getRow, titleLabel and columns for rows. `search` is { label, value, onChange } and `sort` is
// { options, value, onChange }.
export function FilterGrid({
  variant = 'card',
  filters,
  search,
  sort,
  loadingLabel = 'Loading results',
  display,
  children,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { Results, Skeleton } = variants[variant];
  const { pages } = filters;

  return (
    <Box sx={styles.root}>
      <FilterGridControls
        search={search}
        sort={sort}
        count={pages.total}
        isFiltered={filters.isFiltered}
        onClear={filters.reset}
      >
        {children}
      </FilterGridControls>
      {
        pages.isLoading && !pages.results
          ? <Skeleton {...display} count={pages.pageSize} label={loadingLabel} />
          // A failed load has already toasted, so there's nothing more to show.
          : !pages.results
              ? null
              : pages.results.length === 0
                ? (
                    <Typography sx={styles.empty}>
                      {filters.isFiltered ? 'Nothing matches these filters.' : 'Nothing here yet.'}
                    </Typography>
                  )
                : <Results {...display} pages={pages} loadingLabel={loadingLabel} />
      }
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
  };
}
