import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Box, Chip, Link, Typography } from '@mui/material';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ExploreCard({ Icon, title, description, badge, href }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const content = (
    <>
      <Box aria-hidden sx={styles.icon}>
        <Icon fontSize="inherit" />
      </Box>
      <Box sx={styles.text}>
        <Typography variant="h5" component="h3">{title}</Typography>
        <Typography variant="body2" sx={styles.description}>{description}</Typography>
      </Box>
      {
        badge
          ? <Chip variant="label" label={badge} size="small" sx={styles.end} />
          : <OpenInNewIcon aria-hidden fontSize="small" sx={styles.end} />
      }
    </>
  );

  return href
    ? (
        <Link
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          underline="none"
          sx={[styles.root, styles.link]}
        >
          {content}
        </Link>
      )
    : <Box sx={styles.root}>{content}</Box>;
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: 2,
      height: '100%',
      p: 2,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
      color: theme.palette.text.primary,
    },
    link: {
      'transition': theme.transitions.create(['border-color', 'box-shadow']),
      '&:hover, &:focus-visible': {
        borderColor: theme.palette.primary.main,
        boxShadow: theme.tokens.shadows.glowMd,
      },
    },
    icon: {
      display: 'flex',
      flexShrink: 0,
      fontSize: theme.spacing(4),
      color: theme.palette.primary.main,
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      minWidth: 0,
    },
    description: {
      color: theme.palette.text.secondary,
    },
    // Last in the row, whatever the text's length.
    end: {
      flexShrink: 0,
      ml: 'auto',
      color: theme.palette.text.secondary,
    },
  };
}
