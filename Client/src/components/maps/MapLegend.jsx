import { Box, Divider, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';
import { mapLegend } from './mapData';
import { MapLegendItem } from './MapLegendItem';

export function MapLegend() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="aside" sx={styles.root}>
      <Typography variant="h2" sx={styles.title}>Map Legend</Typography>
      <Divider sx={styles.divider} />
      <Box component="ul" sx={styles.list}>
        {mapLegend.map((entry, index) => (
          <MapLegendItem key={entry.file} entry={entry} order={index} />
        ))}
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      ...entrance(theme, 0),
      display: 'flex',
      flexDirection: 'column',
      maxHeight: { md: '60dvh' },
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: 1,
      borderColor: theme.palette.divider,
      borderRadius: 1,
    },
    // The list carries the padding so its scrollbar sits against the card's edge.
    title: {
      px: 2,
      pt: 2,
      color: theme.palette.primary.main,
    },
    divider: {
      mt: 0.5,
      mb: 1.5,
      mx: 2,
    },
    list: {
      flex: 1,
      minHeight: 0,
      overflowY: { md: 'auto' },
      listStyle: 'none',
      m: 0,
      px: 2,
      pb: 2,
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
    },
  };
}
