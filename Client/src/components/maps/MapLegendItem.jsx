import { Box, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/theme/motion';

export function MapLegendItem({ entry, order }) {
  const theme = useTheme();
  const styles = getStyles(theme, order);

  return (
    <Box component="li" sx={styles.root}>
      <Box component="img" src={entry.icon} alt="" sx={styles.icon} />
      <Box>
        <Typography variant="body1" sx={styles.name}>{entry.name}</Typography>
        <Typography variant="body2" sx={styles.description}>{entry.description}</Typography>
      </Box>
    </Box>
  );
}

function getStyles(theme, order) {
  return {
    root: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: 1.5,
      // Capped so the last entries don't wait seconds.
      ...entrance(theme, 2 + Math.min(order, 8)),
    },
    icon: {
      flexShrink: 0,
      width: theme.spacing(4.5),
      height: theme.spacing(4.5),
      objectFit: 'contain',
    },
    name: {
      fontWeight: 600,
    },
    description: {
      color: theme.palette.text.secondary,
    },
  };
}
