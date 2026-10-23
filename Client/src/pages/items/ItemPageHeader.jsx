import { Box, Link, Skeleton, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { getItemIcon } from '../../utilities/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';
import { entrance } from '../../utilities/motion';

const nonEchoSlots = ['Anchor', 'Consumable'];

export function ItemPageHeader({ slug, item, eternal, isLoading }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const iconUrl = getItemIcon(slug);

  return (
    <Box component="section" aria-labelledby="item-name" sx={styles.root}>
      <Box sx={styles.icon}>
        {iconUrl && <Box component="img" src={iconUrl} alt="" sx={styles.iconImage} />}
      </Box>
      {
        isLoading
          ? <ItemHeaderSkeleton />
          : item && (
            <Box sx={styles.text}>
              <Typography variant="overline" component="p" sx={entrance(theme, 0)}>
                {item.slot}
                {
                  eternal && (
                    <>
                      {' - '}
                      <Link component={RouterLink} to={`/eternals/${eternal.slug}`} underline="hover">
                        {eternal.name}
                      </Link>
                    </>
                  )
                }
                {!eternal && !nonEchoSlots.includes(item.slot) && ' - Echo Item'}
              </Typography>
              <Typography variant="h1" id="item-name" sx={entrance(theme, 1)}>{item.name}</Typography>
              {item.lore && <Typography sx={styles.lore}>{item.lore}</Typography>}
            </Box>
          )
      }
    </Box>
  );
}

function ItemHeaderSkeleton() {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Box role="progressbar" aria-label="Loading item" sx={styles.text}>
      <Skeleton variant="text" sx={styles.skeletonSlot} />
      <Skeleton variant="text" sx={styles.skeletonName} />
      <Skeleton variant="text" sx={styles.skeletonLore} />
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: { xs: 'column', sm: 'row' },
      alignItems: { xs: 'flex-start', sm: 'center' },
      gap: { xs: 2, md: 4 },
    },
    icon: {
      display: 'flex',
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      width: { xs: theme.spacing(12), md: theme.spacing(18) },
      aspectRatio: '1',
      p: 0.5,
      bgcolor: theme.palette.background.paper,
      border: `1px solid ${theme.palette.divider}`,
      borderRadius: theme.tokens.radius.lg,
      boxShadow: theme.tokens.shadows.panel,
    },
    iconImage: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain',
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
      minWidth: 0,
      maxWidth: theme.spacing(90),
    },
    lore: {
      color: theme.palette.text.secondary,
      fontStyle: 'italic',
      ...entrance(theme, 2),
    },
    skeletonSlot: {
      typography: 'overline',
      width: theme.spacing(16),
    },
    skeletonName: {
      typography: 'h1',
      width: theme.spacing(40),
      maxWidth: '100%',
    },
    skeletonLore: {
      typography: 'body1',
      width: theme.spacing(60),
      maxWidth: '100%',
    },
  };
}
