import { useRef, useState } from 'react';
import { Box, Chip, ClickAwayListener, Tooltip } from '@mui/material';
import { toNumeral } from '../../utilities/game/abilityLevels';
import { useTheme } from '../../utilities/hooks/useTheme';

// A mechanic's name, with its glossary definition in a tooltip that opens on hover, focus or tap.
// A tap keeps it open until the next tap elsewhere, instead of MUI's touch timeout.
// One unlocked past level 1 is marked with that level. It's a list item unless `component` says
// otherwise, such as a span in running text.
export function MechanicChip({ mechanic, component = 'li' }) {
  const theme = useTheme();
  const styles = getStyles(theme, mechanic.unlockedAtLevel);
  const isUnlockedLater = mechanic.unlockedAtLevel > 1;
  const [isOpen, setIsOpen] = useState(false);
  const isTouch = useRef(false);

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

  function handlePointerDown(event) {
    isTouch.current = event.pointerType === 'touch';
  }

  function handleClick() {
    if (isTouch.current) {
      setIsOpen(true);
    }
  }

  return (
    <ClickAwayListener onClickAway={() => setIsOpen(false)}>
      <Tooltip
        title={mechanic.definition}
        describeChild
        arrow
        open={isOpen}
        onOpen={() => setIsOpen(true)}
        onClose={() => setIsOpen(false)}
        disableTouchListener
      >
        <Chip
          component={component}
          clickable={false}
          label={label}
          size="small"
          tabIndex={0}
          sx={styles.root}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
        />
      </Tooltip>
    </ClickAwayListener>
  );
}

function getStyles(theme, unlockedAtLevel) {
  return {
    root: {
      ...theme.typography.overline,
      'position': 'relative',
      'height': 'auto',
      'py': 0.25,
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
