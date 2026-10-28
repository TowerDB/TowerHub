import { Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTheme } from '../../utilities/hooks/useTheme';
import { IconTile } from '../items/IconTile';

// A card laid out like the game's tooltips: a header, then CardSections as children. Without a
// title there's no header. With `to` the whole card links within the site; with `href`, to another
// site in a new tab. An Icon (an MUI icon) stands in for the iconUrl image.
export function Card({ id, iconUrl, Icon, Title, subtitle, accent, Tags, to, href, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const linkProps = getLinkProps(to, href);

  return (
    <Box
      component="article"
      aria-labelledby={Title ? id : undefined}
      {...linkProps}
      sx={[styles.root, linkProps && styles.link]}
    >
      {
        Title && (
          <CardHeader
            id={id}
            iconUrl={iconUrl}
            Icon={Icon}
            Title={Title}
            subtitle={subtitle}
            accent={accent}
            endAdornment={Tags}
          />
        )
      }
      {children}
    </Box>
  );
}

function getLinkProps(to, href) {
  if (to) {
    return { component: RouterLink, to };
  }
  if (href) {
    return { component: 'a', href, target: '_blank', rel: 'noopener noreferrer' };
  }

  return null;
}

// An icon beside a small subtitle line and the title. The accent, if any, follows the subtitle in
// the theme's accent color. The Tags, if any, such as chips, sits at the far end.
function CardHeader({ id, iconUrl, Icon, Title, subtitle, accent, endAdornment }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.header}>
      <IconTile src={iconUrl} Icon={Icon} aspectRatio="1" />
      {endAdornment && <Box sx={styles.tags}>{endAdornment}</Box>}
      <Box sx={styles.headerText}>
        <Typography variant="overline" component="p">
          {subtitle}
          {
            accent && (
              <>
                <Box component="span" aria-hidden="true"> - </Box>
                <Box component="span" sx={styles.accent}>{accent}</Box>
              </>
            )
          }
        </Typography>
        <Typography variant="h5" component="h3" id={id}>{Title}</Typography>
      </Box>
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      boxShadow: theme.tokens.shadows.panel,
    },
    link: {
      'display': 'block',
      'color': 'inherit',
      'textDecoration': 'none',
      'transition': theme.transitions.create(['border-color', 'box-shadow']),
      '&:hover, &:focus-visible': {
        borderColor: theme.palette.primary.main,
        boxShadow: theme.tokens.shadows.glowMd,
      },
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      gap: 1.5,
      px: 2,
      py: 1.5,
    },
    headerText: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.25,
      minWidth: 0,
    },
    // Last in the row, though first in the markup, so it's read before the title it follows.
    tags: {
      order: 1,
      flexShrink: 0,
      ml: 'auto',
    },
    accent: {
      color: theme.palette.primary.main,
    },
  };
}
