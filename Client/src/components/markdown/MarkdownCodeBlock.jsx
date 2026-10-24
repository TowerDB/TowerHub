import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MarkdownCodeBlock({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box component="pre" sx={styles.root}>{children}</Box>;
}

function getStyles(theme) {
  return {
    root: {
      'my': 3,
      'px': 2.25,
      'py': 2,
      'overflowX': 'auto',
      'bgcolor': theme.palette.background.default,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      // Undoes MarkdownCode's inline styles.
      '& code': {
        p: 0,
        bgcolor: 'transparent',
        border: 'none',
        color: theme.palette.text.secondary,
        fontFamily: theme.tokens.fonts.mono,
        fontSize: '0.875rem',
        lineHeight: 1.7,
        whiteSpace: 'pre',
      },
    },
  };
}
