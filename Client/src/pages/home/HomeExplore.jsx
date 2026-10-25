import ForumIcon from '@mui/icons-material/Forum';
import StyleIcon from '@mui/icons-material/Style';
import { Box, Typography } from '@mui/material';
import { useId } from 'react';
import { ExploreCard } from '../../components/cards/ExploreCard';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/motion';

const cards = [
  {
    key: 'draft',
    Icon: StyleIcon,
    title: 'Draft tool',
    description: 'Plan a draft with the eternals and items on the table.',
    badge: 'Coming soon',
  },
  {
    key: 'discord',
    Icon: ForumIcon,
    title: 'Join our Discord',
    description: 'Talk strategy, share builds and meet the community.',
    href: 'https://discord.gg/XxHMzADqUE',
  },
];

export function HomeExplore() {
  const theme = useTheme();
  const styles = getStyles(theme);
  const headingId = useId();

  return (
    <Box component="section" aria-labelledby={headingId} sx={styles.root}>
      <Typography variant="h2" id={headingId}>Explore more on TowerHub</Typography>
      <Box component="ul" sx={styles.grid}>
        {
          cards.map(({ key, ...card }, index) => (
            <Box component="li" key={key} sx={styles.card(index)}>
              <ExploreCard {...card} />
            </Box>
          ))
        }
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    // The title's distance from the cards matches the feeds'. The negative margin pulls the section
    // up toward the feed above it.
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: { xs: 0, sm: 0.5 },
      mt: -1,
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: 'repeat(2, minmax(0, 1fr))',
        md: 'repeat(3, minmax(0, 1fr))',
      },
      gap: 1,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    card: (order) => entrance(theme, order),
  };
}
