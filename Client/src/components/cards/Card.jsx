import { Box, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';
import { IconTile } from '../items/IconTile';

// A card laid out like the game's tooltips: a header, then CardSections as children. Without a
// title there's no header.
export function Card({ id, iconUrl, Title, subtitle, accent, Tags, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="article" aria-labelledby={Title ? id : undefined} sx={styles.root}>
      {
        Title && (
          <CardHeader
            id={id}
            iconUrl={iconUrl}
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

// An icon beside a small subtitle line and the title. The accent, if any, follows the subtitle in
// the theme's accent color. The Tags, if any, such as chips, sits at the far end.
function CardHeader({ id, iconUrl, Title, subtitle, accent, endAdornment }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.header}>
      <IconTile src={iconUrl} aspectRatio="1" />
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
