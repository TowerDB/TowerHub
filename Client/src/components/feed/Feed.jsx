import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';
import { useId, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useApi } from '../../utilities/hooks/useApi';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { sortOptions as defaultSortOptions, toSortedPath } from '../../utilities/content/sort';
import { cardKinds } from '../cards/cardKinds';
import { LoadingRegion } from '../skeletons/LoadingRegion';
import { SortToggle } from '../filters/SortToggle';

export function Feed({
  title,
  to,
  list,
  count = 3,
  compactCount = count,
  sortOptions = defaultSortOptions,
  initialSort = sortOptions[0].value,
  loadingLabel = `Loading ${title.toLowerCase()}`,
  getKey,
  getCard,
  kind = 'thumbnail',
}) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { Card, Skeleton } = cardKinds[kind];
  // Read on the first render, so a desktop doesn't load the compact count and then the full one.
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const size = isDesktop ? count : compactCount;
  const headingId = useId();
  const [sort, setSort] = useState(initialSort);
  const { data: items, isLoading } = useApi(
    async (signal) => (await list({ sort, pageSize: size }, signal)).items,
    `${sort}/${size}`,
  );

  return (
    <Box component="section" aria-labelledby={headingId} sx={styles.root}>
      <Box sx={styles.header}>
        <Typography variant="h2" id={headingId}>{title}</Typography>
        {
          sortOptions.length > 1 && (
            <SortToggle options={sortOptions} value={sort} onChange={setSort} />
          )
        }
      </Box>
      {
        isLoading
          ? (
              <LoadingRegion
                label={loadingLabel}
                count={size}
                Skeleton={Skeleton}
                sx={styles.grid(size)}
              />
            )
          : items?.length === 0
            ? <Typography sx={styles.empty}>Nothing here yet.</Typography>
            : items
              ? (
                  <Box component="ul" sx={styles.grid(size)}>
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
      {
        items?.length !== 0 && (
          <Button
            component={RouterLink}
            to={toSortedPath(to, sort, sortOptions)}
            variant="text"
            endIcon={<ArrowForwardIcon />}
            sx={styles.viewAll}
          >
            View all
          </Button>
        )
      }
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 0.75, sm: 0.5 },
    },
    // The sorts go under the title on phones, and across from it on wider screens.
    header: {
      'display': 'flex',
      'flexDirection': { xs: 'column', sm: 'row' },
      'alignItems': { xs: 'stretch', sm: 'center' },
      'justifyContent': 'space-between',
      'gap': { xs: 1.5, sm: 2 },
      'mb': -1,
      // Raise the title and the sorts without moving the cards.
      '& > h2': {
        position: 'relative',
        top: theme.spacing(-0.5),
      },
      '& > [role="group"]': {
        position: 'relative',
        top: theme.spacing(-1),
      },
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
    viewAll: {
      alignSelf: 'flex-end',
      px: 2,
    },
  };
}
