// Each matches its cap in BuildRequest on the server.
export const maxNameLength = 60;
export const maxSummaryLength = 2000;
export const maxTags = 3;

// In the order the server's Tag enum declares them, which is the order a build lists them in.
export const buildTags = ['Frontline', 'Sustain', 'Mobile', 'Nuker', 'Utility', 'Durable'];

// Each of a loadout's slots, by its key in a build's loadout, with the item slot it takes. A slot
// with few items lists them all before anything is typed.
export const gearSlots = [
  { key: 'crown', slot: 'Crown', label: 'Crown' },
  { key: 'amulet', slot: 'Amulet', label: 'Amulet' },
  { key: 'firstWeapon', slot: 'Weapon', label: 'First weapon' },
  { key: 'secondWeapon', slot: 'Weapon', label: 'Second weapon' },
];
export const consumableSlots = [
  { key: 'anchor', slot: 'Anchor', label: 'Anchor', minimumCharacters: 0 },
  { key: 'consumable', slot: 'Consumable', label: 'Healing consumable', minimumCharacters: 0 },
];

const maxDescriptionLength = 160;

// Anyone signed in with a username publishes builds, unless they're banned.
export function canPublishBuilds(user) {
  return Boolean(user?.username && !user.isBanned);
}

// The build's summary, cut short enough for a search result.
export function describeBuild(build) {
  const summary = build.summary.replace(/\s+/g, ' ');
  return summary.length > maxDescriptionLength
    ? `${summary.slice(0, maxDescriptionLength - 1).trimEnd()}…`
    : summary;
}
