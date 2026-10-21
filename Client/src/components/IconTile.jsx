import { Box } from '@mui/material';
import { useTheme } from '../utilities/hooks/useTheme';

export function IconTile({ src, aspectRatio = '16 / 9' }) {
  const theme = useTheme();
  const styles = getStyles(theme, aspectRatio);

  return (
    <Box sx={styles.root}>
      {src && <Box component="img" src={src} alt="" loading="lazy" sx={styles.icon} />}
    </Box>
  );
}

function getStyles(theme, aspectRatio) {
  return {
    root: {
      display: 'flex',
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      height: theme.spacing(6),
      aspectRatio,
      p: 0.5,
      bgcolor: theme.palette.background.default,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.sm,
    },
    icon: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain',
    },
  };
}
