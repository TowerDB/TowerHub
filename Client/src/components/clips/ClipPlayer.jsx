import { Box } from '@mui/material';
import { getClipEmbedUrl } from '../../utilities/content/clips';
import { useTheme } from '../../utilities/hooks/useTheme';

// A 16:9 frame that plays the clip, and stays empty without one. Keyed by the clip, so the next
// clip gets a player of its own rather than the last one's state.
export function ClipPlayer({ clip, isAutoplay = false, sx }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={[styles.root, sx]}>
      {
        clip && (
          <Box
            key={clip.id}
            component="iframe"
            src={getClipEmbedUrl(clip, { isAutoplay })}
            title={clip.title}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            sx={styles.frame}
          />
        )
      }
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      position: 'relative',
      aspectRatio: '16 / 9',
      bgcolor: theme.palette.background.default,
    },
    frame: {
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      border: 0,
    },
  };
}
