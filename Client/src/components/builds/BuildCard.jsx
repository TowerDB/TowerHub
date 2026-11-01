import { Box, Chip, Link, Tooltip, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { getItemIcon, getSetBonusIcon } from '../../utilities/game/gameArt';
import { useTheme } from '../../utilities/hooks/useTheme';
import { IconTile } from '../items/IconTile';
import { RoleBadge } from '../users/RoleBadge';

export function BuildCard({ build, isEager = false }) {
  const theme = useTheme();
  const styles = getStyles(theme);

  return (
    <Link component={RouterLink} to={`/builds/${build.slug}`} underline="none" sx={styles.root}>
      <Box sx={styles.text}>
        <Typography variant="h5" component="h3" noWrap>{build.name}</Typography>
        <Typography variant="overline" component="p" noWrap>
          {build.author}
          <RoleBadge role={build.authorRole} />
        </Typography>
      </Box>
      <Box sx={styles.items}>
        {
          build.items.map((item, index) => (
            <IconTile key={index} src={getItemIcon(item.slug)} aspectRatio="1" size={5} isEager={isEager} />
          ))
        }
      </Box>
      <Box sx={styles.footer}>
        <Box sx={styles.chips}>
          {build.tags.map((tag) => <Chip key={tag} variant="label" label={tag} size="small" />)}
        </Box>
        <Box sx={styles.bonuses}>
          {
            build.setBonuses.map((bonus) => (
              <Tooltip
                key={bonus.eternalSlug}
                title={(
                  <>
                    <Box component="span" sx={styles.bonusName}>{bonus.name}</Box>
                    {bonus.description}
                  </>
                )}
                arrow
                enterTouchDelay={0}
              >
                <Box
                  component="img"
                  src={getSetBonusIcon(bonus.eternalSlug)}
                  alt={bonus.name}
                  sx={styles.bonusIcon}
                />
              </Tooltip>
            ))
          }
        </Box>
      </Box>
    </Link>
  );
}

function getStyles(theme) {
  return {
    root: {
      'display': 'flex',
      'flexDirection': 'column',
      'gap': 1.5,
      'height': '100%',
      'p': 2,
      'bgcolor': theme.palette.background.paper,
      'border': `1px solid ${theme.palette.divider}`,
      'borderRadius': 1,
      'color': theme.palette.text.primary,
      'transition': theme.transitions.create(['border-color', 'box-shadow']),
      '&:hover, &:focus-visible': {
        borderColor: theme.palette.primary.main,
        boxShadow: theme.tokens.shadows.glowMd,
      },
    },
    text: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
    },
    items: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1,
    },
    // Pushed to the bottom, so cards in a row line their chips up. As tall as a chip even with
    // none, so a build without tags or set bonuses is as tall as BuildCardSkeleton.
    footer: {
      display: 'flex',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 1,
      minHeight: theme.spacing(3),
      mt: 'auto',
    },
    chips: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 1,
    },
    bonuses: {
      display: 'flex',
      flexShrink: 0,
      gap: 1,
      ml: 'auto',
    },
    bonusName: {
      display: 'block',
      color: theme.palette.secondary.main,
    },
    bonusIcon: {
      display: 'block',
      height: theme.spacing(3),
      width: 'auto',
    },
  };
}
