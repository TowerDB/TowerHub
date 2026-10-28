import { Box, Link, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router';
import { useTheme } from '../../utilities/hooks/useTheme';
import { getThumbnail } from '../../utilities/game/gameArt';

export function EternalThumbnail({ eternal }) {
  const theme = useTheme();
  const styles = getStyles(theme, eternal.slug);
  const imageUrl = getThumbnail(eternal.slug);

  return (
    <Link
      component={RouterLink}
      to={`/eternals/${eternal.slug}`}
      underline="none"
      sx={[styles.root, !eternal.isActive && styles.outOfRotation]}
    >
      <Box sx={styles.frame}>
        {imageUrl && <Box component="img" src={imageUrl} alt="" loading="lazy" sx={styles.image} />}
      </Box>
      <Box sx={styles.caption}>
        <Typography variant="h5" component="div">{eternal.name}</Typography>
        <Typography variant="caption" component="div" sx={styles.title}>{eternal.title}</Typography>
      </Box>
      {
        !eternal.isActive && (
          <Typography variant="caption" component="div" sx={styles.outOfRotationLabel}>
            Out of rotation
          </Typography>
        )
      }
    </Link>
  );
}

function getStyles(theme, slug) {
  const [main, accent, strength = 1] = theme.tokens.eternalColors[slug] ?? [];
  const portrait = main
    ? [
        `radial-gradient(90% 60% at 50% 30%, ${alpha(main, 0.22 * strength)}, transparent 75%)`,
        `linear-gradient(180deg, ${alpha(accent, 0.2 * strength)}, ${theme.tokens.colors.background})`,
      ].join(', ')
    : theme.tokens.gradients.portrait;

  return {
    root: {
      'display': 'grid',
      'gridTemplateRows': 'auto 1fr',
      'height': '100%',
      'overflow': 'hidden',
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      'color': theme.palette.text.primary,
      'transition': theme.transitions.create(['transform', 'border-color', 'box-shadow']),
      '& img': {
        transition: theme.transitions.create(['transform', 'filter']),
      },
      '&:hover, &:focus-visible': {
        transform: `translateY(${theme.spacing(-0.5)})`,
        borderColor: theme.palette.primary.main,
        boxShadow: theme.tokens.shadows.glowMd,
      },
      '&:hover img, &:focus-visible img': {
        transform: 'scale(1.06)',
      },
      '@media (prefers-reduced-motion: reduce)': {
        '&:hover, &:focus-visible, &:hover img, &:focus-visible img': {
          transform: 'none',
        },
      },
    },
    outOfRotation: {
      '& img': {
        filter: 'grayscale(1)',
      },
      '&:hover img, &:focus-visible img': {
        filter: 'none',
      },
    },
    frame: {
      gridArea: '1 / 1',
      aspectRatio: '3 / 4',
      overflow: 'hidden',
    },
    // The padding keeps the art off the card's edges; it stands on the divider above the caption.
    // The backdrop is on the image, so the out-of-rotation grayscale covers it too.
    image: {
      display: 'block',
      boxSizing: 'border-box',
      width: '100%',
      height: '100%',
      pt: 1,
      px: 1.5,
      objectFit: 'contain',
      objectPosition: 'bottom',
      transformOrigin: 'bottom',
      background: portrait,
    },
    caption: {
      gridArea: '2 / 1',
      display: 'flex',
      flexDirection: 'column',
      gap: 0.25,
      px: 1.5,
      py: 1.25,
      borderTop: `1px solid ${theme.palette.divider}`,
    },
    title: {
      color: theme.palette.text.secondary,
    },
    // The grid lays it over the bottom of the art, and zIndex keeps it above the image while the
    // image zooms on hover.
    outOfRotationLabel: {
      gridArea: '1 / 1',
      alignSelf: 'end',
      zIndex: 1,
      py: 0.5,
      bgcolor: theme.tokens.colors.scrim,
      borderTop: `1px solid ${theme.palette.divider}`,
      color: theme.palette.text.secondary,
      fontWeight: 600,
      textAlign: 'center',
    },
  };
}
