import { Box, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { MarkdownBody } from './MarkdownBody';

export function MarkdownPreview({ markdown }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.root}>
      {
        markdown.trim()
          ? <MarkdownBody markdown={markdown} />
          : <Typography variant="body2" sx={styles.empty}>Nothing to preview yet.</Typography>
      }
    </Box>
  );
}

function getStyles(theme) {
  return {
    // As tall as the editor's body field, so switching tabs doesn't move what's below.
    root: {
      minHeight: theme.spacing(40),
      p: 2,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    empty: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
    },
  };
}
