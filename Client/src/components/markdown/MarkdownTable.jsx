import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// A table wider than the screen scrolls inside its own box, so the page never scrolls sideways.
export function MarkdownTable({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      <table>{children}</table>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      'my': 3,
      'overflowX': 'auto',
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      '& table': {
        minWidth: '100%',
        borderCollapse: 'collapse',
      },
      '& th, & td': {
        px: 1.75,
        py: 1.25,
        borderBottom: `1px solid ${theme.palette.divider}`,
        textAlign: 'left',
        whiteSpace: 'nowrap',
      },
      '& tr:last-child td': {
        borderBottom: 'none',
      },
      '& th': {
        bgcolor: theme.tokens.colors.panelElevated,
        color: theme.palette.text.primary,
        fontFamily: theme.tokens.fonts.heading,
        fontWeight: 700,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
      },
      '& td': {
        color: theme.palette.text.secondary,
      },
    },
  };
}
