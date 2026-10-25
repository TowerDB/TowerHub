import { Box, Skeleton } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ThumbnailCardSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Box sx={styles.frame}>
        <Skeleton variant="rectangular" sx={styles.image} />
      </Box>
      <Box sx={styles.text}>
        <Skeleton variant="text" sx={styles.overline} />
        <Skeleton variant="text" sx={styles.title} />
        <Box>
          {
            ['100%', '95%', '60%'].map((width) => (
              <Skeleton key={width} variant="text" sx={styles.summary(width)} />
            ))
          }
        </Box>
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    frame: {
      aspectRatio: '16 / 9',
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      px: 2,
      py: 1.5,
    },
    // Sized by the same type styles as the text they stand in for.
    overline: {
      typography: 'overline',
      width: '40%',
    },
    title: {
      typography: 'h5',
      width: '70%',
    },
    summary: (width) => ({
      typography: 'body2',
      width,
    }),
  };
}
