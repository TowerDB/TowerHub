import { ObsoleteChip } from '../ObsoleteChip';
import { StatusChip } from '../StatusChip';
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
        build.unavailableItems.length > 0 && (
          <ObsoleteChip
            Details={`The following items are no longer available in the game: ${build.unavailableItems.join(', ')}`}
          />
        )
      }
    </>
  );
}
