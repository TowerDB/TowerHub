import { Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

const blockTags = new Set(['img', 'build-embed', 'ability-embed']);

export function MarkdownParagraph({ node, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  // An image renders as a figure and a build or ability as a card, which can't go inside a <p>.
  const hasBlock = node?.children?.some((child) => blockTags.has(child.tagName));

  return (
    <Typography component={hasBlock ? 'div' : 'p'} sx={styles.root}>{children}</Typography>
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
