import { Box, Typography } from '@mui/material';
import { getUpgrades, toNumeral } from '../../utilities/game/abilityLevels';
import { useTheme } from '../../utilities/hooks/useTheme';

// What each upgrade level adds to an item's abilities. Renders nothing when there are none.
export function ItemUpgrades({ abilities }) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const upgrades = getUpgrades(abilities);
  // Only a weapon, with two abilities, needs to say which one an upgrade is for.
  const namesAbilities = abilities.length > 1;

  return upgrades.length > 0
    ? (
        <Box component="ul" sx={styles.root}>
          {
            upgrades.map((upgrade) => (
              <Box component="li" key={`${upgrade.level}-${upgrade.abilityName}-${upgrade.text}`} sx={styles.upgrade}>
                <Box component="span" aria-hidden="true" sx={[styles.level, styles.levelColors[upgrade.level]]}>
                  {toNumeral(upgrade.level)}
                </Box>
                <Typography variant="body2" component="span">
                  {/* Some upgrades call out abilities by name */}
                  {namesAbilities && <Box component="span" sx={styles.abilityName}>{upgrade.abilityName}: </Box>}
                  {upgrade.text}
                </Typography>
              </Box>
            ))
          }
        </Box>
      )
    : null;
}

function getStyles(theme) {
  return {
    root: {
      display: 'flex',
      flexDirection: 'column',
      gap: 0.5,
      m: 0,
      p: 0,
      listStyle: 'none',
    },
    upgrade: {
      display: 'flex',
      alignItems: 'baseline',
      gap: 1,
    },
    // Wide enough for "III", so the text after every numeral lines up.
    level: {
      flexShrink: 0,
      minWidth: theme.spacing(3),
      fontFamily: theme.tokens.fonts.heading,
      fontWeight: 700,
    },
    levelColors: {
      2: { color: theme.tokens.levelColors[2] },
      3: { color: theme.tokens.levelColors[3] },
    },
    abilityName: {
      fontWeight: 600,
    },
  };
}
