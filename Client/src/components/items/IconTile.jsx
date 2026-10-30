import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// Images load lazily unless isEager, which is for ones in view when the page opens.
// The tile is `size` theme spacing units tall. An Icon (an MUI icon) stands in for the image.
// A portrait, such as an eternal's full-body icon, fills the tile from the top and is cut off
// below, so it doesn't shrink to a small figure. A zoom other than 1 scales the image within the
// same tile, cropping what overflows.
export function IconTile({
  src,
  Icon,
  aspectRatio = '16 / 9',
  size = 6,
  isPortrait = false,
  isEager = false,
  zoom = 1,
}) {
  const theme = useTheme();
  const styles = getStyles(theme, aspectRatio, size, zoom);

  return (
    <Box sx={[styles.root, (isPortrait || zoom !== 1) && styles.portraitRoot]}>
      {Icon && <Icon aria-hidden fontSize="large" sx={styles.glyph} />}
      {
        src && (
          <Box
            component="img"
            src={src}
            alt=""
            loading={isEager ? 'eager' : 'lazy'}
            sx={[styles.icon, isPortrait && styles.portrait, zoom !== 1 && styles.zoomed]}
          />
        )
      }
    </Box>
  );
}

function getStyles(theme, aspectRatio, size, zoom) {
  return {
    root: {
      display: 'flex',
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      height: theme.spacing(size),
      aspectRatio,
      p: 0.5,
      bgcolor: theme.palette.background.default,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.sm,
    },
    glyph: {
      color: theme.palette.primary.main,
    },
    icon: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain',
    },
    portraitRoot: {
      p: 0,
      overflow: 'hidden',
    },
    zoomed: {
      scale: String(zoom),
    },
    portrait: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: 'top',
    },
  };
}
