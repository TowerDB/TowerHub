import BuildIcon from '@mui/icons-material/Build';
import DiamondIcon from '@mui/icons-material/Diamond';
import MapIcon from '@mui/icons-material/Map';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import PestControlIcon from '@mui/icons-material/PestControl';
import { Box, Chip, Typography } from '@mui/material';
import { useId } from 'react';
import { Card } from '../../components/cards/Card';
import { CardSection } from '../../components/cards/CardSection';
import { DiscordIcon } from '../../components/icons/DiscordIcon';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { SectionHubPage } from '../hubs/SectionHubPage';

export function ExplorePage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <SectionHubPage title="Explore" description="Explore what the tower has to offer.">
      <Box sx={styles.sections}>
        <ExploreSection title="Database">
          <Box component="ul" sx={styles.grid}>
            <ExploreCard
              id="explore-items"
              order={0}
              Icon={DiamondIcon}
              Title="Items"
              description="Browse every item, its abilities and upgrades."
              to="/explore/items"
            />
            <ExploreCard
              id="explore-maps"
              order={1}
              Icon={MapIcon}
              Title="Maps"
              description="Explore the maps of Arkheron."
              to="/explore/maps"
            />
            <ExploreCard
              id="explore-terminology"
              order={2}
              Icon={MenuBookIcon}
              Title="Terminology"
              description="Look up the terms and mechanics of Arkheron."
              to="/explore/terminology"
            />
            <ExploreCard
              id="explore-monsters"
              order={3}
              Icon={PestControlIcon}
              Title="Monsters"
              Tags={<Chip variant="label" label="Coming soon" size="small" />}
              description="The monsters of Arkheron are coming soon."
            />
          </Box>
        </ExploreSection>
        <ExploreSection title="Tools">
          <Box component="ul" sx={styles.grid}>
            <ExploreCard
              id="explore-tools"
              order={0}
              Icon={BuildIcon}
              Title="Tools"
              Tags={<Chip variant="label" label="Coming soon" size="small" />}
              description="Tools for Arkheron are coming soon."
            />
          </Box>
        </ExploreSection>
        <ExploreSection title="Community">
          <Box component="ul" sx={styles.grid}>
            <ExploreCard
              id="explore-discord"
              order={0}
              Icon={DiscordIcon}
              Title="Join our Discord"
              description="Talk strategy, share builds and meet the community."
              href="https://discord.gg/XxHMzADqUE"
            />
          </Box>
        </ExploreSection>
      </Box>
    </SectionHubPage>
  );
}

function ExploreSection({ title, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const headingId = useId();

  return (
    <Box component="section" aria-labelledby={headingId} sx={styles.section}>
      <Typography variant="h2" id={headingId}>{title}</Typography>
      {children}
    </Box>
  );
}

function ExploreCard({ order, description, ...card }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="li" sx={styles.card(order)}>
      <Card {...card}>
        <CardSection>
          <Typography variant="body2">{description}</Typography>
        </CardSection>
      </Card>
    </Box>
  );
}

function getStyles(theme) {
  return {
    sections: {
      display: 'grid',
      gap: 4,
    },
    section: {
      display: 'grid',
      gap: 1.5,
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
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
