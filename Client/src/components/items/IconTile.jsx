import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// Images load lazily unless isEager, which is for ones in view when the page opens.
// The tile is `size` theme spacing units tall. An Icon (an MUI icon) stands in for the image.
export function IconTile({ src, Icon, aspectRatio = '16 / 9', size = 6, isEager = false }) {
  const theme = useTheme();
  const styles = getStyles(theme, aspectRatio, size);

  return (
    <Box sx={styles.root}>
      {Icon && <Icon aria-hidden fontSize="large" sx={styles.glyph} />}
      {src && <Box component="img" src={src} alt="" loading={isEager ? 'eager' : 'lazy'} sx={styles.icon} />}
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
  };
}
