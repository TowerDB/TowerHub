import fallback from '../../assets/artwork/fallback-small.webp';
import keyartMain from '../../assets/artwork/keyart-main.webp';
import towerBackground from '../../assets/TowerBackground.webp';

const eternalCards = import.meta.glob('../../assets/eternals/*/card.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
// The images that have an option of their own, in General, aren't listed again here.
const artwork = import.meta.glob([
  '../../assets/artwork/*.webp',
  '!../../assets/artwork/{fallback,fallback-small,hero,keyart-main}.webp',
], {
  eager: true,
  import: 'default',
  query: '?no-inline',
});
const mapFloors = import.meta.glob('../../assets/map/Map_Floor*.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Capitalizes the first word and spaces the rest: concept-art-1 is Concept art 1.
function toLabel(name) {
  return capitalize(name.replaceAll('-', ' '));
}

// The file name without its folder and extension.
function getName(path) {
  return path.split('/').pop().replace('.webp', '');
}

// The folder's images by name. Gameplay screenshots get their own group, kept together after the
// rest because the picker only groups options that sit side by side.
const artworkOptions = Object.entries(artwork).map(([path, image]) => {
  const name = getName(path);
  const group = name.startsWith('gameplay-') ? 'Gameplay' : 'Artwork';

  return { key: `artwork/${name}`, label: toLabel(name), group, image };
});

// The key is what's saved on a guide, so a key is never renamed, only added to. `GuideEditRequest`
// accepts keys of this shape.
export const guideThumbnails = [
  ...Object.entries(eternalCards).map(([path, image]) => {
    const slug = path.split('/').at(-2);

    return { key: `eternal/${slug}`, label: capitalize(slug), group: 'Eternals', image };
  }),
  { key: 'fallback', label: 'Eternals', group: 'Artwork', image: fallback },
  { key: 'tower-background', label: 'Tower', group: 'Artwork', image: towerBackground },
  { key: 'keyart-main', label: 'Main menu', group: 'Artwork', image: keyartMain },
  ...artworkOptions.filter(({ group }) => group === 'Artwork'),
  ...artworkOptions.filter(({ group }) => group === 'Gameplay'),
  ...Object.entries(mapFloors).map(([path, image]) => {
    const floor = getName(path).replace('Map_Floor', '');

    return { key: `map/floor-${floor}`, label: `Floor ${floor}`, group: 'Maps', image };
  }),
];

// The image for a guide's thumbnail key, or the fallback when it's null or no longer exists.
export function getGuideThumbnail(key) {
  return guideThumbnails.find((thumbnail) => thumbnail.key === key)?.image ?? fallback;
}
