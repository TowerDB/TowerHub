import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// Images load lazily unless isEager, which is for ones in view when the page opens.
// The tile is `size` theme spacing units tall. An Icon (an MUI icon) stands in for the image.
// A portrait, such as an eternal's full-body icon, fills the tile from the top and is cut off
// below, so it doesn't shrink to a small figure.
export function IconTile({
  src,
  Icon,
  aspectRatio = '16 / 9',
  size = 6,
  isPortrait = false,
  isEager = false,
}) {
  const theme = useTheme();
  const styles = getStyles(theme, aspectRatio, size);

  return (
    <Box sx={[styles.root, isPortrait && styles.portraitRoot]}>
      {Icon && <Icon aria-hidden fontSize="large" sx={styles.glyph} />}
      {
        src && (
          <Box
            component="img"
            src={src}
            alt=""
            loading={isEager ? 'eager' : 'lazy'}
            sx={[styles.icon, isPortrait && styles.portrait]}
          />
        )
      }
    </Box>
  );
}

function getStyles(theme, aspectRatio, size) {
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
    portrait: {
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      objectPosition: 'top',
    },
  };
}
