import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MarkdownList({ ordered = false, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return <Box component={ordered ? 'ol' : 'ul'} sx={styles.root}>{children}</Box>;
}

function getStyles(theme) {
  return {
    root: {
      'my': 2.5,
      'pl': 3,
      'color': theme.palette.text.secondary,
      'lineHeight': 1.8,
      '& li': {
        mb: 1,
      },
      '& li::marker': {
        color: theme.palette.primary.main,
      },
      // A list inside a list sits close under its item.
      '& ol, & ul': {
        mt: 1,
      },
    },
  };
}
