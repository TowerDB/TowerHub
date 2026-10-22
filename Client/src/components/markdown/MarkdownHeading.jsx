import { Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

// Each level drops by one, so a `#` heading in the Markdown sits under the page's own h1.
const levels = {
  1: { variant: 'h3', component: 'h2' },
  2: { variant: 'h4', component: 'h3' },
  3: { variant: 'h5', component: 'h4' },
  4: { variant: 'h6', component: 'h5' },
  5: { variant: 'h6', component: 'h6' },
  6: { variant: 'h6', component: 'h6' },
};

export function MarkdownHeading({ level, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { variant, component } = levels[level] ?? levels[6];

  return (
    <Typography variant={variant} component={component} sx={styles.root}>{children}</Typography>
  );
}

function getStyles(theme) {
  return {
    root: {
      mt: 4.5,
      mb: 1.75,
      color: theme.palette.text.primary,
    },
  };
}
