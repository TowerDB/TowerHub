import { Alert, Box } from '@mui/material';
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
                The following items belong to eternals that are out of rotation: {build.outOfRotationItems.join(', ')}
              </Alert>
            )
          }
          {
            build.unavailableItems.length > 0 && (
              <Alert severity="error">
                This build uses items that are no longer in game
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
  };
}
