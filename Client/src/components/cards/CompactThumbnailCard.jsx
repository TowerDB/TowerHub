import { Box, Link, Skeleton, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import fallbackImage from '../../assets/artwork/fallback-small.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

// A ThumbnailCard laid out as a row, for narrow vertical lists. It has no summary.
export function CompactThumbnailCard({ to, imageUrl, overline, title, isEager = false }) {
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
          decoding="async"
          referrerPolicy="no-referrer"
          sx={styles.image}
        />
      </Box>
      <Box sx={styles.text}>
        {overline && <Typography variant="overline" component="p" noWrap>{overline}</Typography>}
        <Typography variant="h5" component="h3" sx={styles.title}>{title}</Typography>
      </Box>
    </Link>
  );
}

function getStyles(theme) {
  return {
    root: {
      'display': 'flex',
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
      flexShrink: 0,
      width: '40%',
      aspectRatio: '16 / 9',
      overflow: 'hidden',
      bgcolor: theme.palette.background.default,
      borderRight: `1px solid ${theme.palette.divider}`,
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
      justifyContent: 'center',
      gap: 0.25,
      minWidth: 0,
      px: 1.5,
      py: 1,
    },
    title: {
      display: '-webkit-box',
      overflow: 'hidden',
      WebkitBoxOrient: 'vertical',
      WebkitLineClamp: 2,
    },
  };
}

export function CompactThumbnailCardSkeleton() {
  const theme = useTheme();
  const styles = getSkeletonStyles(theme);

  return (
    <Box sx={styles.root}>
      <Box sx={styles.frame}>
        <Skeleton variant="rectangular" sx={styles.image} />
      </Box>
      <Box sx={styles.text}>
        <Skeleton variant="text" sx={styles.overline} />
        <Skeleton variant="text" sx={styles.title} />
        <Skeleton variant="text" sx={styles.title} />
      </Box>
    </Box>
  );
}

function getSkeletonStyles(theme) {
  return {
    root: {
      display: 'flex',
      height: '100%',
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    frame: {
      flexShrink: 0,
      width: '40%',
      aspectRatio: '16 / 9',
      borderRight: `1px solid ${theme.palette.divider}`,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      gap: 0.25,
      flex: 1,
      px: 1.5,
      py: 1,
    },
    // Sized by the same type styles as the text they stand in for.
    overline: {
      typography: 'overline',
      width: '50%',
    },
    title: {
      typography: 'h5',
      width: '90%',
    },
  };
}
