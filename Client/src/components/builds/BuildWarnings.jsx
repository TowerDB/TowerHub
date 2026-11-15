import { Alert, Box, Tooltip } from '@mui/material';
import { OutdatedAlert } from '../alerts/OutdatedAlert';
import { BuildChanges } from './BuildChanges';

// Additional alerts for out of date or obsolete builds
export function BuildWarnings({ build, sx }) {
  const styles = getStyles();
  const hasWarnings = build.changes.length > 0
    || build.outOfRotationItems.length > 0
    || build.unavailableItems.length > 0;

  return hasWarnings
    ? (
        <Box sx={[styles.root, sx]}>
          {
            build.changes.length > 0 && (
              <OutdatedAlert
                Details={<BuildChanges patch={build.patch} subjects={build.changes} />}
              />
            )
          }
          {
            build.outOfRotationItems.length > 0 && (
              <Alert severity="warning">
                <Tooltip
                  title={build.outOfRotationItems.map((name) => <div key={name}>{name}</div>)}
                  enterTouchDelay={0}
                >
                  <Box component="span" tabIndex={0} sx={styles.hint}>
                    Some items belong to eternals that are out of rotation
                  </Box>
                </Tooltip>
              </Alert>
            )
          }
          {
            build.unavailableItems.length > 0 && (
              <Alert severity="error">
                <Tooltip
                  title={build.unavailableItems.map((name) => <div key={name}>{name}</div>)}
                  enterTouchDelay={0}
                >
                  <Box component="span" tabIndex={0} sx={styles.hint}>
                    This build uses items that are no longer in game
                  </Box>
                </Tooltip>
              </Alert>
            )
          }
        </Box>
      )
    : null;
}

function getStyles() {
  return {
    root: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-start',
      gap: 1,
    },
    // Dotted, so it reads as something to hover or tap for the list.
    hint: {
      textDecoration: 'underline dotted',
      textUnderlineOffset: '0.25em',
      cursor: 'help',
    },
  };
}
