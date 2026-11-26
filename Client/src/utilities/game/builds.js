import { stripMarkdown } from '../content/markdown';

// Each matches its cap in BuildRequest on the server.
export const maxNameLength = 60;
export const maxSummaryLength = 3000;
export const maxTags = 3;

// In the order the server's Tag enum declares them, which is the order a build lists them in.
export const buildTags = [
  'Frontline', 'Sustain', 'Mobile', 'Nuker', 'Utility', 'Durable', 'Meta', 'OffMeta', 'BeginnerFriendly',
];

// The tags whose names aren't how they read.
const tagLabels = { OffMeta: 'Off-Meta', BeginnerFriendly: 'Beginner Friendly' };

export function getTagLabel(tag) {
  return tagLabels[tag] ?? tag;
}

const gearPlaceholder = 'Search by name or eternal';

// Each of a loadout's slots, by its key in a build's loadout, with the item slot it takes.
export const gearSlots = [
  { key: 'crown', slot: 'Crown', label: 'Crown', placeholder: gearPlaceholder },
  { key: 'amulet', slot: 'Amulet', label: 'Amulet', placeholder: gearPlaceholder },
  { key: 'firstWeapon', slot: 'Weapon', label: 'First weapon', placeholder: gearPlaceholder },
  { key: 'secondWeapon', slot: 'Weapon', label: 'Second weapon', placeholder: gearPlaceholder },
];
export const consumableSlots = [
  { key: 'anchor', slot: 'Anchor', label: 'Anchor' },
  { key: 'consumable', slot: 'Consumable', label: 'Healing consumable' },
];

const maxDescriptionLength = 160;

// The build's summary as plain text, cut short enough for a search result.
export function describeBuild(build) {
  const summary = stripMarkdown(build.summary);
  return summary.length > maxDescriptionLength
    ? `${summary.slice(0, maxDescriptionLength - 1).trimEnd()}…`
    : summary;
}
