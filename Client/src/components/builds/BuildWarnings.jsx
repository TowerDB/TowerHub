import { ObsoleteChip } from '../chips/ObsoleteChip';
import { StatusChip } from '../chips/StatusChip';
import { UnavailableChip } from '../chips/UnavailableChip';
import { BuildChanges } from './BuildChanges';

// Additional chips for out of date or obsolete builds
export function BuildWarnings({ build }) {
  return (
    <>
      {
        build.changes.length > 0 && (
          <StatusChip
            label="Outdated"
            color="warning"
            Details={<BuildChanges patch={build.patch} subjects={build.changes} />}
          />
        )
      }
      {
        build.outOfRotationItems.length > 0 && (
          <UnavailableChip
            Details={`The following items belong to eternals that are out of rotation: ${build.outOfRotationItems.join(', ')}`}
          />
        )
      }
      {
        build.unavailableItems.length > 0 && (
          <ObsoleteChip
            Details={`The following items are no longer available in the game:\n ${build.unavailableItems.join(', ')}`}
          />
        )
      }
    </>
  );
}
