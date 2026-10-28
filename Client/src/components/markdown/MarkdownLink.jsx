import { Link } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router';
import { useTheme } from '../../utilities/hooks/useTheme';
import { isInternalHref } from '../../utilities/content/links';

// resolveLink has already turned any link it refuses into an empty href, which shows as plain
// text rather than a dead link. Links elsewhere open in a new tab.
export function MarkdownLink({ href, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return !href
    ? <>{children}</>
    : isInternalHref(href)
      ? <Link component={RouterLink} to={href} underline="always" sx={styles.root}>{children}</Link>
      : (
          <Link href={href} target="_blank" rel="noopener noreferrer" underline="always" sx={styles.root}>
            {children}
          </Link>
        );
}

function getStyles(theme) {
  return {
    root: {
      'color': theme.palette.primary.main,
      'textDecorationColor': alpha(theme.palette.primary.main, 0.4),
      'textUnderlineOffset': '0.2em',
      // A long URL wraps rather than widen the page.
      'overflowWrap': 'anywhere',
      '&:hover': {
        color: theme.palette.primary.light,
      },
    },
  };
}
