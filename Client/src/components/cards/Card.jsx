import { Box, Typography } from '@mui/material';
import useTheme from '../../utilities/hooks/useTheme';

// A card laid out like the game's tooltips: a header, then CardSections as children.
export default function Card({ id, iconUrl, title, subtitle, accent, children }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box component="article" aria-labelledby={id} sx={styles.root}>
      <CardHeader id={id} iconUrl={iconUrl} title={title} subtitle={subtitle} accent={accent} />
      {children}
    </Box>
  );
}

// An icon beside a small subtitle line and the title. The accent, if any, follows the subtitle in
// the theme's accent color.
function CardHeader({ id, iconUrl, title, subtitle, accent }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box sx={styles.header}>
      <Box sx={styles.iconTile}>
        {iconUrl && <Box component="img" src={iconUrl} alt="" loading="lazy" sx={styles.icon} />}
      </Box>
      <Box sx={styles.headerText}>
        <Typography variant="overline" component="p" sx={styles.subtitle}>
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
        <Typography variant="h5" component="h3" id={id}>{title}</Typography>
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
    iconTile: {
      display: 'flex',
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      width: theme.spacing(6),
      height: theme.spacing(6),
      p: 0.5,
      bgcolor: theme.palette.background.default,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.sm,
    },
    icon: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain',
    },
    headerText: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.25,
      minWidth: 0,
    },
    subtitle: {
      color: theme.palette.text.secondary,
      lineHeight: 1.5,
    },
    accent: {
      color: theme.palette.primary.main,
    },
  };
}
