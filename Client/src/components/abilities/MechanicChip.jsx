import { Box, Chip, Tooltip } from '@mui/material';
import { toNumeral } from '../../utilities/abilityLevels';
import useTheme from '../../utilities/hooks/useTheme';

// A mechanic's name, with its glossary definition in a tooltip that opens on hover, focus or tap.
// One unlocked past level 1 is marked with that level.
export default function MechanicChip({ mechanic }) {
  const theme = useTheme();
  const styles = getStyles(theme, mechanic.unlockedAtLevel);
  const isUnlockedLater = mechanic.unlockedAtLevel > 1;

  const label = (
    <>
      {mechanic.name}
      {
        isUnlockedLater && (
          <Box component="span" aria-hidden="true" sx={styles.level}>
            {toNumeral(mechanic.unlockedAtLevel)}
          </Box>
        )
      }
    </>
  );

  return (
    <Tooltip title={mechanic.definition} describeChild arrow enterTouchDelay={0}>
      <Chip component="li" label={label} size="small" tabIndex={0} sx={styles.root} />
    </Tooltip>
  );
}

function getStyles(theme, unlockedAtLevel) {
  return {
    root: {
      ...theme.typography.overline,
      'position': 'relative',
      'height': 'auto',
      'py': 0.25,
      'lineHeight': 1.5,
      'borderRadius': theme.tokens.radius.sm,
      'bgcolor': theme.palette.background.default,
      'border': `1px solid ${theme.palette.divider}`,
      'color': theme.palette.secondary.main,
      'cursor': 'help',
      // Stretches the tap area to 44px tall without making the chip look any bigger.
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: `-${theme.spacing(1.25)} 0`,
      },
    },
    level: {
      ml: 0.75,
      color: theme.tokens.levelColors[unlockedAtLevel],
    },
  };
}
