import { Box, Skeleton, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// A card with its demonstration video to the right, or beneath it on phones. While isLoading, a
// skeleton stands in for the video. Without a videoUrl, a placeholder does, unless hidesVideo
// leaves the card alone.
export function ShowcaseRow({ children, isLoading, videoUrl, hidesVideo = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      {children}
      {hidesVideo
        ? null
        : isLoading
          ? <Skeleton variant="rectangular" sx={styles.videoSkeleton} />
          : videoUrl
            ? <Box component="video" src={videoUrl} autoPlay loop muted playsInline sx={styles.video} />
            : (
                <Box sx={[styles.video, styles.placeholder]}>
                  <Typography variant="caption" sx={styles.videoLabel}>Video coming soon</Typography>
                </Box>
              )}
    </Box>
  );
}

function getStyles(theme) {
  const { keyframes, duration, easing } = theme.tokens.motion;

  return {
    root: {
      display: 'grid',
      gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(0, 3fr)' },
      alignItems: 'start',
      gap: { xs: 1.5, md: 3 },
    },
    video: {
      width: '100%',
      aspectRatio: '16 / 9',
      bgcolor: theme.palette.background.default,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      animation: `${keyframes.fade} ${duration.short}ms ${easing.enter} both`,
    },
    placeholder: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    },
    videoLabel: {
      color: theme.palette.text.muted,
    },
    videoSkeleton: {
      width: '100%',
      height: 'auto',
      aspectRatio: '16 / 9',
      borderRadius: 1,
    },
  };
}
