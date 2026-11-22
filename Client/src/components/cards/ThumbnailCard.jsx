import { Box, Link, Skeleton, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import fallbackImage from '../../assets/artwork/fallback-small.webp';
import { useTheme } from '../../utilities/hooks/useTheme';

export function ThumbnailCard({
  to,
  imageUrl,
  overline,
  title,
  summary,
  isEager = false,
  backdropUrl,
  ...rest
}) {
  const theme = useTheme();
  const styles = getStyles(theme, Boolean(backdropUrl));

  return (
    <Link component={RouterLink} to={to} underline="none" sx={[styles.root, rest.styles?.root]}>
      <Box sx={[styles.frame, rest.styles?.frame]}>
        {
          // Backdrop gives us a way to use transparent cutouts without it looking bad
          backdropUrl && (
            <Box
              component="img"
              src={backdropUrl}
              alt=""
              loading={isEager ? 'eager' : 'lazy'}
              decoding="async"
              sx={[styles.image, styles.backdrop]}
            />
          )
        }
        <Box
          component="img"
          src={imageUrl || fallbackImage}
          alt=""
          loading={isEager ? 'eager' : 'lazy'}
          fetchPriority={isEager ? 'high' : 'auto'}
          decoding="async"
          referrerPolicy="no-referrer"
          sx={[styles.image, styles.foreground]}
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

// With a backdrop, the image is a cutout shown whole over it, instead of cropped to fill the frame.
function getStyles(theme, hasBackdrop) {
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
      position: 'relative',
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
    // Darkened so the cutout stands out against it.
    backdrop: {
      position: 'absolute',
      inset: 0,
      filter: 'brightness(0.5)',
    },
    foreground: {
      position: 'relative',
      boxSizing: 'border-box',
      p: hasBackdrop ? 1 : 0,
      objectFit: hasBackdrop ? 'contain' : 'cover',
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

export function ThumbnailCardSkeleton() {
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
        <Box>
          {
            ['100%', '95%', '60%'].map((width) => (
              <Skeleton key={width} variant="text" sx={styles.summary(width)} />
            ))
          }
        </Box>
      </Box>
    </Box>
  );
}

function getSkeletonStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
      overflow: 'hidden',
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: 1,
    },
    frame: {
      aspectRatio: '16 / 9',
      borderBottom: `1px solid ${theme.palette.divider}`,
    },
    image: {
      width: '100%',
      height: '100%',
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      px: 2,
      py: 1.5,
    },
    // Sized by the same type styles as the text they stand in for.
    overline: {
      typography: 'overline',
      width: '40%',
    },
    title: {
      typography: 'h5',
      width: '70%',
    },
    summary: (width) => ({
      typography: 'body2',
      width,
    }),
  };
}
