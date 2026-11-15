import { Alert, Box, ClickAwayListener, Tooltip } from '@mui/material';
import { useState } from 'react';
import { useTheme } from '../../utilities/hooks/useTheme';

export function OutdatedAlert({ Details }) {
  const theme = useTheme();
  const styles = getStyles(theme);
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
        <Alert severity="warning" tabIndex={0} onClick={() => setIsOpen(true)} sx={styles.root}>
          <Box component="span" sx={styles.hint}>This build is out of date</Box>
        </Alert>
      </Tooltip>
    </ClickAwayListener>
  );
}

function getStyles() {
  return {
    root: {
      cursor: 'help',
    },
    // Dotted, so it reads as something to hover or tap for the details.
    hint: {
      textDecoration: 'underline dotted',
      textUnderlineOffset: '0.25em',
    },
  };
}
