import { Box, Button } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTheme } from '../../utilities/hooks/useTheme';
import { SectionHubPage } from '../hubs/SectionHubPage';

const destinations = [{ label: 'Items', to: '/explore/items' }];

export function ExplorePage() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <SectionHubPage title="Explore" description="Browse the game data on TowerHub.">
      <Box component="ul" sx={styles.list}>
        {
          destinations.map(({ label, to }) => (
            <li key={to}>
              <Button component={RouterLink} to={to} variant="outlined" sx={styles.link}>{label}</Button>
            </li>
          ))
        }
      </Box>
    </SectionHubPage>
  );
}

function getStyles(theme) {
  return {
    list: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    link: {
      minHeight: theme.spacing(5.5),
    },
  };
}
