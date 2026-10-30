import { ItemMechanics } from '../../components/items/ItemMechanics';
import { getItemIcon } from './gameArt';

// What FilterGrid's list variant needs to draw an item as a row.
export function getItemRow(item) {
  return {
    to: `/items/${item.slug}`,
    imageUrl: getItemIcon(item.slug),
    title: item.name,
  };
}

export function getItemColumns(theme) {
  return [
    { label: 'Slot', width: theme.spacing(13), getValue: (item) => item.slot },
    { label: 'Eternal', width: theme.spacing(16), getValue: (item) => item.eternalName ?? 'None' },
    {
      label: 'Mechanics',
      width: `minmax(${theme.spacing(20)}, 1fr)`,
      getValue: (item) => <ItemMechanics mechanics={item.mechanics} />,
    },
  ];
}
