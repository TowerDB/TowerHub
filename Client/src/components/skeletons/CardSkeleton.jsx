import { Box, Skeleton } from '@mui/material';
import useTheme from '../../utilities/hooks/useTheme';

// Stands in for a card with a heading and lines of text, below an image if it has a
// mediaAspectRatio.
export default function CardSkeleton({ mediaAspectRatio, lines = 2 }) {
  const theme = useTheme();
  const styles = getStyles(theme, mediaAspectRatio);

  return (
    <Box sx={styles.root}>
      {mediaAspectRatio && <Skeleton variant="rectangular" sx={styles.media} />}
      <Box sx={styles.text}>
        <Skeleton variant="text" sx={styles.heading} />
        {Array.from({ length: lines - 1 }, (_, index) => (
          <Skeleton key={index} variant="text" sx={styles.line} />
        ))}
      </Box>
    </Box>
  );
}

function getStyles(theme, mediaAspectRatio) {
  return {
    root: {
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    media: {
      width: '100%',
      height: 'auto',
      aspectRatio: mediaAspectRatio,
    },
    text: {
      'display': 'flex',
      'flexDirection': 'column',
      'gap': 0.25,
      'px': 1.5,
      'py': 1.25,
      '&:not(:first-child)': {
        borderTop: `1px solid ${theme.palette.divider}`,
      },
    },
    // Sized by the same type styles as the text they stand in for.
    heading: {
      typography: 'h5',
      width: '60%',
    },
    line: {
      typography: 'caption',
      width: '85%',
    },
  };
}
