import { Box, Button } from '@mui/material';
import { usePagination } from '../../utilities/hooks/usePagination';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { cardKinds } from '../cards/cardKinds';
import { LoadingRegion } from '../skeletons/LoadingRegion';

// FilterGrid's card variant. Given pages from the server, it shows every result they hold, and Load
// more asks for the next page.
export function CardResults({
  results,
  pages,
  isLoading,
  loadingLabel,
  pageSize = 9,
  resetKey,
  getKey,
  getCard,
  kind = 'thumbnail',
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { Card, Skeleton } = cardKinds[kind];
  const local = usePagination(results?.length ?? 0, pageSize, resetKey);
  const { page, pageCount } = pages ?? local;
  const eagerCount = 9;
  const isLoadingMore = Boolean(pages?.isLoading && results);

  function handleLoadMore() {
    if (pages) {
      pages.loadMore();
    }
    else {
      local.setPage(page + 1);
    }
  }

  return isLoading
    ? (
        <LoadingRegion
          label={loadingLabel}
          count={pageSize}
          Skeleton={Skeleton}
          sx={styles.grid}
        />
      )
    : results
      ? (
          <Box sx={styles.root}>
            <Box component="ul" sx={styles.grid}>
              {
                results.slice(0, page * pageSize).map((result, index) => (
                  <Box component="li" key={getKey(result)} sx={styles.card(index % pageSize)}>
                    <Card {...getCard(result)} isEager={index < eagerCount} />
                  </Box>
                ))
              }
              {
                isLoadingMore && (
                  <LoadingRegion
                    component="li"
                    label={loadingLabel}
                    count={Math.min(pageSize, pages.total - results.length)}
                    Skeleton={Skeleton}
                    sx={styles.more}
                  />
                )
              }
            </Box>
            {
              page < pageCount && !isLoadingMore && (
                <Button variant="outlined" onClick={handleLoadMore} sx={styles.loadMore}>
                  Load more
                </Button>
              )
            }
          </Box>
        )
      : null;
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 3,
    },
    // Twelve to a set fills whole rows of one, two or three.
    grid: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: 'repeat(2, minmax(0, 1fr))',
        md: 'repeat(3, minmax(0, 1fr))',
      },
      gap: { xs: 1.5, sm: 2 },
      width: '100%',
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    // Each set rises in a card at a time, counting from its own first card.
    card: (order) => entrance(theme, order),
    // The next page's placeholders take the grid's next cells, as the cards they stand in for will.
    more: {
      display: 'contents',
    },
    // Full width on phones, where it's the next thing a thumb reaches for.
    loadMore: {
      width: { xs: '100%', sm: 'auto' },
      minHeight: theme.spacing(theme.tokens.layout.buttonHeight),
      px: 4,
    },
  };
}
