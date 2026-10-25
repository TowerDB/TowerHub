import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Box, Button, Typography } from '@mui/material';
import { useId, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/motion';
import { sortOptions as defaultSortOptions, toSortedPath } from '../../utilities/sort';
import { cardKinds } from '../cards/cardKinds';
import { LoadingRegion } from '../skeletons/LoadingRegion';
import { SortToggle } from '../SortToggle';

export function Feed({
  title,
  to,
  list,
  count = 3,
  sortOptions = defaultSortOptions,
  loadingLabel = `Loading ${title.toLowerCase()}`,
  getKey,
  getCard,
  kind = 'thumbnail',
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { Card, Skeleton } = cardKinds[kind];
  const headingId = useId();
  const [sort, setSort] = useState(sortOptions[0].value);
  const { data: items, isLoading } = useApi(
    async (signal) => (await list({ sort, pageSize: count }, signal)).items,
    `${sort}/${count}`,
  );

  return (
    <Box component="section" aria-labelledby={headingId} sx={styles.root}>
      <Box sx={styles.header}>
        <Typography variant="h2" id={headingId}>{title}</Typography>
        <SortToggle options={sortOptions} value={sort} onChange={setSort} />
      </Box>
      {
        isLoading
          ? (
              <LoadingRegion
                label={loadingLabel}
                count={count}
                Skeleton={Skeleton}
                sx={styles.grid(count)}
              />
            )
          : items?.length === 0
            ? <Typography sx={styles.empty}>Nothing here yet.</Typography>
            : items
              ? (
                  <Box component="ul" sx={styles.grid(count)}>
                    {
                      items.map((item, index) => (
                        <Box component="li" key={getKey(item)} sx={styles.card(index)}>
                          <Card {...getCard(item)} isEager />
                        </Box>
                      ))
                    }
                  </Box>
                )
              : null
      }
      <Button
        component={RouterLink}
        to={toSortedPath(to, sort, sortOptions)}
        variant="text"
        endIcon={<ArrowForwardIcon />}
        sx={styles.viewAll}
      >
        View all
      </Button>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 1.5, sm: 2 },
    },
    // The sorts go under the title on phones, and across from it on wider screens.
    header: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      alignItems: { xs: 'stretch', sm: 'center' },
      justifyContent: 'space-between',
      gap: { xs: 1.5, sm: 2 },
    },
    empty: {
      py: 4,
      color: theme.palette.text.secondary,
      textAlign: 'center',
    },
    // Stacked on phones, at most three to a row on tablets, and all in one row on wider screens.
    grid: (count) => ({
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: `repeat(${Math.min(count, 3)}, minmax(0, 1fr))`,
        md: `repeat(${count}, minmax(0, 1fr))`,
      },
      gap: 1,
      m: 0,
      p: 0,
      listStyle: 'none',
    }),
    card: (order) => entrance(theme, order),
    // Pulled up toward the cards it belongs to, closer than the feed's gap.
    viewAll: {
      alignSelf: 'flex-end',
      mt: -1,
      px: 2,
    },
  };
}
