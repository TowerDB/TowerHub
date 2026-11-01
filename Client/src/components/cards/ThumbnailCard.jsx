import { Box, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import fallbackImage from '../../assets/artwork/fallback-small.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ThumbnailCard({ to, imageUrl, overline, title, summary, isEager = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Link component={RouterLink} to={to} underline="none" sx={styles.root}>
      <Box sx={styles.frame}>
        <Box
          component="img"
          src={imageUrl || fallbackImage}
          alt=""
          loading={isEager ? 'eager' : 'lazy'}
          fetchPriority={isEager ? 'high' : 'auto'}
          decoding="async"
          referrerPolicy="no-referrer"
          sx={styles.image}
        />
      </Box>
      <Box sx={styles.text}>
        {overline && <Typography variant="overline" component="p" noWrap>{overline}</Typography>}
        <Typography variant="h5" component="h3" noWrap>{title}</Typography>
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
    // Always three lines tall, cut off after the third, so with the one-line overline and title
    // above it every card is as tall as ThumbnailCardSkeleton.
    summary: {
      display: '-webkit-box',
      overflow: 'hidden',
      WebkitBoxOrient: 'vertical',
      WebkitLineClamp: 3,
      minHeight: `${3 * theme.typography.body2.lineHeight}em`,
      color: theme.palette.text.secondary,
    },
  };
}
