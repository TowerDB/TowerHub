import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ThumbnailCard({ to, imageUrl, overline, title, summary }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Link component={RouterLink} to={to} underline="none" sx={styles.root}>
      <Box sx={styles.frame}>
        {imageUrl && <Box component="img" src={imageUrl} alt="" loading="lazy" sx={styles.image} />}
      </Box>
      <Box sx={styles.text}>
        {overline && <Typography variant="overline" component="p">{overline}</Typography>}
        <Typography variant="h5" component="h3">{title}</Typography>
        {summary && <Typography variant="body2" sx={styles.summary}>{summary}</Typography>}
      </Box>
    </Link>
  );
}

function getStyles(theme) {
  return {
    root: {
      'display': 'flex',
      'flexDirection': 'column',
      'height': '100%',
      'overflow': 'hidden',
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      'color': theme.palette.text.primary,
      'transition': theme.transitions.create(['border-color', 'box-shadow']),
      '&:hover, &:focus-visible': {
        borderColor: theme.palette.primary.main,
        boxShadow: theme.tokens.shadows.glowMd,
      },
      '&:hover img, &:focus-visible img': {
        scale: '1.04',
      },
    },
    // Keeps its shape without an image, so the cards in a row still line up.
    frame: {
      aspectRatio: '16 / 9',
      overflow: 'hidden',
      bgcolor: theme.palette.background.default,
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    image: {
      display: 'block',
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      transition: theme.transitions.create('scale'),
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      px: 2,
      py: 1.5,
    },
    // Cut off after three lines, so a long summary doesn't make its card taller than the rest.
    summary: {
      display: '-webkit-box',
      overflow: 'hidden',
      WebkitBoxOrient: 'vertical',
      WebkitLineClamp: 3,
      color: theme.palette.text.secondary,
    },
  };
}
