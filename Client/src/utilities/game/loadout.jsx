import { ItemCard } from '../../components/cards/ItemCard';
import { getItemIcon, getItemVideo } from './gameArt';

// An item as a Loadout entry. cardProps go to its ItemCard.
export function getItemEntry(item, cardProps) {
  return {
    key: item.slug,
    name: item.name,
    iconUrl: getItemIcon(item.slug),
    videoUrl: getItemVideo(item.slug),
    Card: <ItemCard item={item} {...cardProps} />,
  };
}
