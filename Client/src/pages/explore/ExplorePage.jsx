import { Box } from '@mui/material';
import conceptArt1 from '../../assets/artwork/concept-art-1.webp';
import conceptArt3 from '../../assets/artwork/concept-art-3.webp';
import gameplay2 from '../../assets/artwork/gameplay-2.webp';
import gameplay3 from '../../assets/artwork/gameplay-3.webp';
import mapFloor1 from '../../assets/map/Map_Floor1.webp';
import remnants from '../../assets/monsters/Remnants.webp';
import { ThumbnailCard } from '../../components/cards/ThumbnailCard';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { SectionHubPage } from '../hubs/SectionHubPage';

export function ExplorePage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <SectionHubPage
      title="Explore"
      description="Explore what the tower has to offer."
    >
      <Box component="ul" sx={styles.grid}>
        <Box component="li" sx={styles.card(0)}>
          <ThumbnailCard
            to="/explore/items"
            imageUrl={gameplay2}
            title="Items"
            summary="Browse every item, its abilities and upgrades."
            isEager
          />
        </Box>
        <Box component="li" sx={styles.card(3)}>
          <ThumbnailCard
            to="/explore/monsters"
            imageUrl={remnants}
            backdropUrl={conceptArt1}
            title="Monsters"
            summary="Meet the monsters that roam the tower."
            isEager
          />
        </Box>
        <Box component="li" sx={styles.card(1)}>
          <ThumbnailCard
            to="/explore/maps"
            imageUrl={mapFloor1}
            title="Maps"
            summary="Explore the maps of Arkheron."
            isEager
          />
        </Box>
        <Box component="li" sx={styles.card(2)}>
          <ThumbnailCard
            to="/explore/terminology"
            imageUrl={conceptArt3}
            title="Terminology"
            summary="Look up the terms and mechanics of Arkheron."
            isEager
          />
        </Box>
        <Box component="li" sx={styles.card(4)}>
          <ThumbnailCard
            to="/clips"
            imageUrl={gameplay3}
            title="Clip of the Week"
            summary="Vote on the community's best clips, and submit your own."
            isEager
          />
        </Box>
      </Box>
    </SectionHubPage>
  );
}

function getStyles(theme) {
  return {
    // Stacked on phones, two across on tablets and four to a row on wider screens.
    grid: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: 'repeat(2, minmax(0, 1fr))',
        md: 'repeat(4, minmax(0, 1fr))',
      },
      gap: 1,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    card: (order) => entrance(theme, order),
  };
}
