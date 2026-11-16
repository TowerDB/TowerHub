import { Box } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { getYouTubeId } from '../../utilities/content/youtube';
import { MarkdownYouTube } from './MarkdownYouTube';

// A ```yt block holding a YouTube address is a video; anything else stays code.
export function MarkdownCodeBlock({ children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const code = children?.props;
  const youTubeId = code?.className === 'language-yt' && typeof code.children === 'string'
    ? getYouTubeId(code.children)
    : null;

  return youTubeId
    ? <MarkdownYouTube id={youTubeId} />
    : <Box component="pre" sx={styles.root}>{children}</Box>;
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
