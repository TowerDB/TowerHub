import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Box, Button, Typography, useMediaQuery } from '@mui/material';
import { useId, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { useApi } from '../../utilities/hooks/useApi';
import { useInView } from '../../utilities/hooks/useInView';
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
  mobileCount = count,
  sortOptions = defaultSortOptions,
  initialSort = sortOptions[0].value,
  loadingLabel = `Loading ${title.toLowerCase()}`,
  getKey,
  getCard,
  kind = 'thumbnail',
  // Stacks the cards one to a row at every width, for a narrow column, instead of the grid.
  isVertical = false,
}) {
  const theme = useTheme();
  const [revealRef, isRevealed] = useInView();
  const styles = getStyles(theme, isRevealed);
  // Read on the first render, so a desktop doesn't load the mobile count and then the full one.
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const { Card, Skeleton } = cardKinds[kind];
  const size = isDesktop ? count : mobileCount;
  const headingId = useId();
  const [sort, setSort] = useState(initialSort);
  const { data: items, isLoading } = useApi(
    async (signal) => (await list({ sort, pageSize: size }, signal)).items,
    `${sort}/${size}`,
  );

  return (
    <Box component="section" ref={revealRef} aria-labelledby={headingId} sx={styles.root}>
      <Box sx={[styles.header, styles.reveal(0)]}>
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
                sx={isVertical ? styles.list : styles.grid(size)}
              />
            )
          : items?.length === 0
            ? <Typography sx={styles.empty}>Nothing here yet.</Typography>
            : items
              ? (
                  <Box component="ul" sx={isVertical ? styles.list : styles.grid(size)}>
                    {
                      items.map((item, index) => (
                        <Box component="li" key={getKey(item)} sx={styles.reveal(index + 1)}>
                          <Card {...getCard(item, kind)} isEager />
                        </Box>
                      ))
                    }
                  </Box>
                )
              : null
      }
      {
        to && items?.length !== 0 && (
          <Button
            component={RouterLink}
            to={toSortedPath(to, sort, sortOptions)}
            variant="text"
            endIcon={<ArrowForwardIcon />}
            sx={[styles.viewAll, styles.reveal(size + 1)]}
          >
            View all
          </Button>
        )
      }
    </Box>
  );
}

function getStyles(theme, isRevealed) {
  return {
    // Hidden until the feed scrolls into view, then each part rises in its turn.
    reveal: (order) => (isRevealed ? entrance(theme, order) : { opacity: 0 }),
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
      'mb': -0.25,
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
    // A swipable row on phones, with the next card peeking in. At most three to a row on
    // tablets, and all in one row on wider screens.
    grid: (count) => ({
      'display': 'grid',
      'gridTemplateColumns': {
        xs: 'none',
        sm: `repeat(${Math.min(count, 3)}, minmax(0, 1fr))`,
        md: `repeat(${count}, minmax(0, 1fr))`,
      },
      'gridAutoFlow': { xs: 'column', sm: 'row' },
      'gridAutoColumns': { xs: '85%', sm: 'auto' },
      'overflowX': { xs: 'auto', sm: 'visible' },
      'scrollSnapType': { xs: 'x mandatory', sm: 'none' },
      'overscrollBehaviorX': 'contain',
      'scrollbarWidth': 'none',
      '&::-webkit-scrollbar': { display: 'none' },
      '& > *': { scrollSnapAlign: 'start' },
      'gap': 1,
      'm': 0,
      'p': 0,
      'listStyle': 'none',
    }),
    // One card to a row at every width, for narrow columns.
    list: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    viewAll: {
      alignSelf: 'flex-end',
      px: 2,
    },
  };
}
