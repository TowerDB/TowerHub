import { Chip, ClickAwayListener, Tooltip } from '@mui/material';
import { useState } from 'react';
import { useTheme } from '../utilities/hooks/useTheme';

export function StatusChip({ label, color, Details }) {
  const theme = useTheme();
  const styles = getStyles(theme, color);
  const [isOpen, setIsOpen] = useState(false);

  return (
    // Clicks only, so scrolling the page on a phone doesn't close it.
    <ClickAwayListener touchEvent={false} onClickAway={() => setIsOpen(false)}>
      <Tooltip
        title={Details}
        open={isOpen}
        onOpen={() => setIsOpen(true)}
        onClose={() => setIsOpen(false)}
        describeChild
        arrow
        disableTouchListener
      >
        <Chip variant="label" label={label} size="small" onClick={() => setIsOpen(true)} sx={styles.root} />
      </Tooltip>
    </ClickAwayListener>
  );
}

function getStyles(theme, color) {
  const tint = theme.palette[color].main;

  return {
    root: {
      'position': 'relative',
      'borderColor': tint,
      'color': tint,
      'cursor': 'help',
      '&:hover, &.Mui-focusVisible': {
        bgcolor: theme.palette.background.default,
        boxShadow: `0 0 0 1px ${tint}`,
      },
      // Stretches the tap area to 44px tall without making the chip look any bigger.
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: `-${theme.spacing(1.25)} 0`,
      },
    },
  };
}
