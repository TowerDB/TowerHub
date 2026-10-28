import { Box } from '@mui/material';
import { MapLegend } from '../../components/maps/MapLegend';
import { MapPanel } from '../../components/maps/MapPanel';
import { SectionHubPage } from '../hubs/SectionHubPage';

export function MapsPage() {
  const styles = getStyles();

  return (
    <SectionHubPage title="Maps" description="Explore the maps of Arkheron.">
      <Box sx={styles.layout}>
        <Box sx={styles.legend}>
          <MapLegend />
        </Box>
        <Box sx={styles.map}>
          <MapPanel />
        </Box>
      </Box>
    </SectionHubPage>
  );
}

function getStyles() {
  return {
    layout: {
      display: 'flex',
      flexDirection: { xs: 'column', md: 'row' },
      alignItems: { md: 'flex-start' },
      gap: 1.5,
    },
    legend: {
      order: { xs: 2, md: 1 },
      flex: { md: '1 1 0' },
      minWidth: 0,
    },
    map: {
      order: { xs: 1, md: 2 },
      flex: { md: '3 1 0' },
      minWidth: 0,
      width: '100%',
    },
  };
}
