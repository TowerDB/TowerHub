import { Box, Button } from '@mui/material';
import { usePagination } from '../../utilities/hooks/usePagination';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/motion';
import { ThumbnailCard } from '../cards/ThumbnailCard';
import { CardSkeleton } from '../skeletons/CardSkeleton';

// FilterGrid's card variant
export function CardResults({
  results,
  isLoading,
  loadingLabel,
  pageSize = 9,
  resetKey,
  getKey,
  getCard,
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { page, pageCount, setPage } = usePagination(results?.length ?? 0, pageSize, resetKey);

  return isLoading
    ? <CardResultsSkeleton count={pageSize} label={loadingLabel} />
    : results
      ? (
          <Box sx={styles.root}>
            <Box component="ul" sx={styles.grid}>
              {
                results.slice(0, page * pageSize).map((result, index) => (
                  <Box component="li" key={getKey(result)} sx={styles.card(index % pageSize)}>
                    <ThumbnailCard {...getCard(result)} />
                  </Box>
                ))
              }
            </Box>
            {
              page < pageCount && (
                <Button variant="outlined" onClick={() => setPage(page + 1)} sx={styles.loadMore}>
                  Load more
                </Button>
              )
            }
          </Box>
        )
      : null;
}

function CardResultsSkeleton({ count, label }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label={label} sx={styles.grid}>
      {
        Array.from({ length: count }, (_, index) => (
          <CardSkeleton key={index} mediaAspectRatio="16 / 9" lines={3} />
        ))
      }
    </Box>
  );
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
    // Full width on phones, where it's the next thing a thumb reaches for.
    loadMore: {
      width: { xs: '100%', sm: 'auto' },
      minHeight: theme.spacing(5.5),
      px: 4,
    },
  };
}
