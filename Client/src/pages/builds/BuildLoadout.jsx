import { Loadout } from '../../components/loadout/Loadout';
import { consumableSlots, gearSlots } from '../../utilities/game/builds';
import { useAppContext } from '../../utilities/hooks/useAppContext';
import { getItemEntry } from '../../utilities/game/loadout';

export function BuildLoadout({ loadout }) {
  const { items, eternals } = useAppContext();
  const eternalNames = new Map(eternals?.map((eternal) => [eternal.slug, eternal.name]));
  const inGame = new Set(items?.map((item) => item.slug));

  function toEntry(item) {
    return getItemEntry(item, {
      eternalName: eternalNames.get(item.eternalSlug),
      isRemoved: Boolean(items) && !inGame.has(item.slug),
    });
  }

  return (
    <Loadout
      groups={[
        { label: 'Gear', entries: gearSlots.map(({ key }) => toEntry(loadout[key])) },
        { label: 'Consumables', entries: consumableSlots.map(({ key }) => toEntry(loadout[key])) },
      ]}
    />
  );
}
