import { Box, Skeleton } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function RowSkeleton({ cellCount = 0 }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Box sx={styles.lead}>
        <Skeleton variant="rectangular" sx={styles.icon} />
        <Box sx={styles.text}>
          <Skeleton variant="text" sx={styles.title} />
          <Skeleton variant="text" sx={styles.subtitle} />
        </Box>
      </Box>
      {
        Array.from({ length: cellCount }, (_, index) => (
          <Skeleton key={index} variant="text" sx={styles.cell} />
        ))
      }
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      alignItems: 'center',
      columnGap: 2,
      px: 2,
      py: 1.5,
    },
    lead: {
      display: 'flex',
      flex: 1,
      alignItems: 'center',
      gap: 1.5,
    },
    icon: {
      flexShrink: 0,
      height: theme.spacing(6),
      aspectRatio: '16 / 9',
      borderRadius: theme.tokens.radius.sm,
    },
    text: {
      flex: 1,
    },
    // Sized by the same type styles as the text they stand in for.
    title: {
      typography: 'h6',
      width: '40%',
    },
    subtitle: {
      typography: 'body2',
      width: '25%',
    },
    cell: {
      typography: 'body2',
      flexShrink: 0,
      width: theme.spacing(8),
    },
  };
}
