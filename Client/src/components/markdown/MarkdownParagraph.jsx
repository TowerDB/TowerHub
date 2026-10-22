import { Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function MarkdownParagraph({ node, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  // An image renders as a figure, which can't go inside a <p>.
  const hasImage = node?.children?.some((child) => child.tagName === 'img');

  return (
    <Typography component={hasImage ? 'div' : 'p'} sx={styles.root}>{children}</Typography>
  );
}

function getStyles(theme) {
  return {
    root: {
      my: 2.5,
      color: theme.palette.text.secondary,
      lineHeight: 1.8,
    },
  };
}
