import { Typography } from '@mui/material';
import { useContext } from 'react';
import { HeadingRefsContext } from '../../utilities/context/headingRefsContext';
import { getHeadingId } from '../../utilities/content/headings';
import { useTheme } from '../../utilities/hooks/useTheme';
import underlineImage from '../../assets/ui/divider.webp';

// Each level drops by one, so a `#` heading in the Markdown sits under the page's own h1.
const levels = {
  1: { variant: 'h2', component: 'h2' },
  2: { variant: 'h2', component: 'h3' },
  3: { variant: 'h4', component: 'h4' },
  4: { variant: 'h5', component: 'h5' },
  5: { variant: 'h6', component: 'h6' },
  6: { variant: 'h6', component: 'h6' },
};

export function MarkdownHeading({ level, node, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { variant, component } = levels[level] ?? levels[6];
  const headingRefs = useContext(HeadingRefsContext);
  const line = node?.position?.start.line;
  const id = line ? getHeadingId(line) : undefined;

  function register(element) {
    if (headingRefs && id) {
      if (element) {
        headingRefs.current.set(id, element);
      }
      else {
        headingRefs.current.delete(id);
      }
    }
  }

  return (
    <Typography
      variant={variant}
      component={component}
      id={id}
      ref={register}
      sx={[styles.root, level === 2 && styles.underlined]}
    >
      {children}
    </Typography>
  );
}

function getStyles(theme) {
  return {
    root: {
      mt: 4.5,
      mb: 1.75,
      // Keeps a heading clear of the top edge when the contents scroll to it.
      scrollMarginTop: theme.spacing(10),
      color: theme.palette.text.primary,
    },
    // A section title (`##`) gets a gold rule beneath it.
    underlined: {
      // Shrinks the heading to its text so the rule is exactly as long.
      'width': 'fit-content',
      'maxWidth': '100%',
      'textShadow': theme.tokens.shadows.textGlowGold,
      '&::after': {
        content: '""',
        display: 'block',
        width: '100%',
        height: theme.spacing(1),
        mt: 0.5,
        backgroundImage: `url(${underlineImage})`,
        backgroundSize: '100% 100%',
        backgroundRepeat: 'no-repeat',
      },
    },
  };
}
