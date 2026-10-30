import { Box, Button } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { cardKinds } from '../cards/cardKinds';
import { LoadingRegion } from '../skeletons/LoadingRegion';

// FilterGrid's card variant. It shows every result the pages hold, and Load more asks the server
// for the next page.
export function CardResults({ pages, loadingLabel, getKey, getCard, kind = 'thumbnail' }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { Card, Skeleton } = cardKinds[kind];
  const { results, pageSize, page, pageCount } = pages;
  const eagerCount = 9;
  const isLoadingMore = pages.isLoading;

  return (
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
          <Button variant="outlined" onClick={pages.loadMore} sx={styles.loadMore}>
            Load more
          </Button>
        )
      }
    </Box>
  );
}

export function CardSkeleton({ count, label, kind = 'thumbnail' }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <LoadingRegion
      label={label}
      count={count}
      Skeleton={cardKinds[kind].Skeleton}
      sx={styles.grid}
    />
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
