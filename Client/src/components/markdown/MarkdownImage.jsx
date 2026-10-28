import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { isLoadableImage } from '../../utilities/content/links';

// An image from another site loads from there, which sees the reader's IP address, as the privacy
// policy says. no-referrer keeps that site from learning which page they're on. A src that isn't
// a web address shows its caption instead.
export function MarkdownImage({ src, alt, title }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return src && isLoadableImage(src)
    ? (
        <Box component="figure" sx={styles.root}>
          <Box
            component="img"
            src={src}
            alt={alt ?? ''}
            title={title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            sx={styles.image}
          />
          {alt && <Box component="figcaption" sx={styles.caption}>{alt}</Box>}
        </Box>
      )
    : <>{alt}</>;
}

function getStyles(theme) {
  return {
    root: {
      my: 3.5,
      mx: 0,
      textAlign: 'center',
    },
    image: {
      maxWidth: '100%',
      height: 'auto',
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    caption: {
      mt: 1,
      typography: 'caption',
      fontStyle: 'italic',
      color: theme.palette.text.secondary,
    },
  };
}
