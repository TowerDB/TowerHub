import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MarkdownCode({ className, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box component="code" className={className} sx={styles.root}>{children}</Box>;
}

function getStyles(theme) {
  return {
    root: {
      px: '0.4em',
      py: '0.12em',
      bgcolor: theme.tokens.colors.panelElevated,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.sm,
      color: theme.palette.primary.main,
      fontFamily: theme.tokens.fonts.mono,
      fontSize: '0.875em',
      // A long token, such as an import string, breaks rather than widen the page.
      overflowWrap: 'anywhere',
    },
  };
}
