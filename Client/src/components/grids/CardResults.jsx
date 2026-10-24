import { Box, Button } from '@mui/material';
import { usePagination } from '../../utilities/hooks/usePagination';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/motion';
import { ThumbnailCard } from '../cards/ThumbnailCard';
import { CardSkeleton } from '../skeletons/CardSkeleton';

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
  Card = ThumbnailCard,
  mediaAspectRatio = '16 / 9',
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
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
        <CardResultsSkeleton
          count={pageSize}
          label={loadingLabel}
          mediaAspectRatio={mediaAspectRatio}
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
                  <Box component="li" role="progressbar" aria-label={loadingLabel} sx={styles.more}>
                    <SkeletonCards
                      count={Math.min(pageSize, pages.total - results.length)}
                      mediaAspectRatio={mediaAspectRatio}
                    />
                  </Box>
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

function CardResultsSkeleton({ count, label, mediaAspectRatio }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label={label} sx={styles.grid}>
      <SkeletonCards count={count} mediaAspectRatio={mediaAspectRatio} />
    </Box>
  );
}

function SkeletonCards({ count, mediaAspectRatio }) {
  return Array.from({ length: count }, (_, index) => (
    <CardSkeleton key={index} mediaAspectRatio={mediaAspectRatio} lines={3} />
  ));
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
      minHeight: theme.spacing(5.5),
      px: 4,
    },
  };
}
