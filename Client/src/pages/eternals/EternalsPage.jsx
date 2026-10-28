import { EternalGrid } from '../../components/eternals/EternalGrid';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { SectionHubPage } from '../hubs/SectionHubPage';

export function EternalsPage() {
  const { eternals, isLoading } = useAppContext();

  // Out of rotation goes last. The API sorts by name, and filtering keeps that order in each group.
  const ordered = eternals && [
    ...eternals.filter((eternal) => eternal.isActive),
    ...eternals.filter((eternal) => !eternal.isActive),
  ];

  return (
    <SectionHubPage
      title="Eternals"
      description="Every eternal in Arkheron, with their lore, set bonuses, items and abilities."
    >
      <EternalGrid isLoading={isLoading} eternals={ordered} />
    </SectionHubPage>
  );
}
