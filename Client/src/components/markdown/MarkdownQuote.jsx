import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MarkdownQuote({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box component="blockquote" sx={styles.root}>{children}</Box>;
}

function getStyles(theme) {
  return {
    root: {
      'my': 3,
      // The border is its only indent, in place of the browser's own.
      'mx': 0,
      'pl': 2.5,
      'borderLeft': `3px solid ${theme.palette.primary.main}`,
      'color': theme.palette.text.secondary,
      'fontStyle': 'italic',
      '& p': {
        my: 1.5,
      },
    },
  };
}
