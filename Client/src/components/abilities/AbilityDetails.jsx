import { Box, Typography } from '@mui/material';
import { Fragment } from 'react';
import { withUnits } from '../../utilities/game/abilityLevels';
import { useTheme } from '../../utilities/hooks/useTheme';
import { MechanicChip } from '../chips/MechanicChip';

export function AbilityDetails({ ability }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const firstLevel = ability.levels[0];
  const hasStats = firstLevel && (firstLevel.damageText || firstLevel.stats.length > 0);

  return (
    <Box sx={styles.root}>
      {
        ability.mechanics.length > 0 && (
          <Box component="ul" aria-label="Mechanics" sx={styles.mechanics}>
            {
              ability.mechanics.map((mechanic) => (
                <MechanicChip key={mechanic.name} mechanic={mechanic} />
              ))
            }
          </Box>
        )
      }
      <Typography variant="body2">
        {ability.description}
      </Typography>
      {
        hasStats && (
          <Box component="dl" sx={styles.stats}>
            {
              firstLevel.damageText && (
                <>
                  <Typography variant="caption" component="dt" sx={styles.statName}>Damage</Typography>
                  <Typography variant="body2" component="dd" sx={styles.statValue}>{firstLevel.damageText}</Typography>
                </>
              )
            }
            {
              firstLevel.stats.map((stat) => (
                <Fragment key={stat.name}>
                  <Typography variant="caption" component="dt" sx={styles.statName}>{stat.name}</Typography>
                  <Typography variant="body2" component="dd" sx={styles.statValue}>
                    {withUnits(stat.value, stat.unit)}
                  </Typography>
                </Fragment>
              ))
            }
          </Box>
        )
      }
    </Box>
  );
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 1,
    },
    mechanics: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 0.75,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    stats: {
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      columnGap: 2,
      rowGap: 0.5,
      m: 0,
    },
    statName: {
      color: theme.palette.text.secondary,
      fontWeight: 600,
      letterSpacing: theme.typography.overline.letterSpacing,
      textTransform: 'uppercase',
    },
    statValue: {
      m: 0,
      fontWeight: 600,
      textAlign: 'right',
    },
  };
}
