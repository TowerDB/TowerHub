import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// The nocookie host sets no cookies until the reader plays the video. The player still loads from
// YouTube, which sees the reader's IP address.
export function MarkdownYouTube({ id }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <Box
        component="iframe"
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title="YouTube video"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        sx={styles.frame}
      />
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      my: 3.5,
      aspectRatio: '16 / 9',
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      overflow: 'hidden',
      bgcolor: theme.palette.background.default,
    },
    frame: {
      display: 'block',
      width: '100%',
      height: '100%',
      border: 'none',
    },
  };
}
