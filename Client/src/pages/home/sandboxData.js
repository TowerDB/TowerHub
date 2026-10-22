// Placeholder posts and items for the FilterGrid sandbox on the home page. The items are patch
// 0.23.0's from Database/Migrations/V2__Seed.sql, with each one's first cooldown and its first
// ability's damage and mechanics.

// this is just placeholder junk for now
const keyarts = import.meta.glob('../../assets/eternals/*/keyart-small.webp', {
  eager: true,
  import: 'default',
});
const itemIcons = import.meta.glob('../../assets/items/*/icon.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

export const eternals = [
  { slug: 'dahla', name: 'Dahla' },
  { slug: 'edani', name: 'Edani' },
  { slug: 'grimwold', name: 'Grimwold' },
  { slug: 'hollow', name: 'Hollow' },
  { slug: 'irenna', name: 'Irenna' },
  { slug: 'karriv', name: 'Karriv' },
  { slug: 'leodin', name: 'Leodin' },
  { slug: 'penelope', name: 'Penelope' },
  { slug: 'ravah', name: 'Ravah' },
  { slug: 'rynshi', name: 'Rynshi' },
  { slug: 'tsubo', name: 'Tsu\'bo' },
  { slug: 'vaton', name: 'Vaton' },
];

const postTemplates = [
  {
    category: 'Patch notes',
    title: (name) => `${name} balance changes`,
    summary: (name) => `Cooldowns, damage and set bonus tuning for ${name}, plus a round of bug fixes.`,
  },
  {
    category: 'Event',
    title: (name) => `${name}'s trial weekend`,
    summary: (name) => `Play ${name} free all weekend and earn an exclusive banner.`,
  },
  {
    category: 'Dev blog',
    title: (name) => `Designing ${name}`,
    // Long enough to be cut off, to show the summary's line limit.
    summary: (name) => `The team walks through ${name} from the first sketch to release: the ideas that were cut, the playtests that changed the kit, why the set bonus works the way it does, and what's planned for future patches.`,
  },
  {
    category: 'Community',
    title: (name) => `${name} fan art spotlight`,
    summary: () => 'This month\'s favorite pieces from the community.',
  },
];

export const postCategories = postTemplates.map((template) => template.category);

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Four posts per eternal, one of each category, every three days back from Oct 19, 2026.
export const posts = Array.from({ length: 30 }, (_, index) => {
  const template = postTemplates[index % postTemplates.length];
  const eternal = eternals[Math.floor(index / postTemplates.length)];

  return {
    slug: `${eternal.slug}-${template.category.toLowerCase().replace(' ', '-')}`,
    title: template.title(eternal.name),
    category: template.category,
    date: dateFormat.format(Date.UTC(2026, 9, 19 - index * 3)),
    summary: template.summary(eternal.name),
    imageUrl: keyarts[`../../assets/eternals/${eternal.slug}/keyart-small.webp`],
  };
});

const itemData = [
  { slug: 'barrage-amulet', name: 'Barrage Amulet', description: 'Launch a damaging cascade of projectiles.', slot: 'Amulet', eternal: null, damage: '40', cooldown: 10, mechanics: ['Pass Through', 'Slow', 'Airborne Attack'], isActive: true },
  { slug: 'invulnerable-amulet', name: 'Invulnerable Amulet', description: 'Become immune to damage for a short time.', slot: 'Amulet', eternal: null, damage: null, cooldown: 13, mechanics: ['Invulnerable'], isActive: true },
  { slug: 'cluster-amulet', name: 'Cluster Amulet', description: 'Drop 3 explosive caltrops.', slot: 'Amulet', eternal: null, damage: '20', cooldown: 12, mechanics: ['AoE'], isActive: true },
  { slug: 'coelacanth', name: 'Coelacanth', description: 'What is this strange item...?', slot: 'Amulet', eternal: null, damage: null, cooldown: 10, mechanics: [], isActive: false },
  { slug: 'slide-amulet', name: 'Slide Amulet', description: 'Slide along the ground without interrupting sprinting.', slot: 'Amulet', eternal: null, damage: '15', cooldown: 10, mechanics: ['Pass Through'], isActive: true },
  { slug: 'healing-mist', name: 'Healing Mist', description: 'A ranged consumable that heals Health and Fortitude in a targeted area. Heal yourself on success.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'healing-mist-bundle', name: 'Healing Mist Bundle', description: 'A ranged consumable that heals Health and Fortitude in a targeted area. Heal yourself on success.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'healing-ward', name: 'Healing Ward', description: 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'healing-ward-bundle', name: 'Healing Ward Bundle', description: 'A destructible ward that heals Health and Fortitude over time in a small Area of Effect.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'health-potion', name: 'Health Potion', description: 'A potion that restores 125 Health.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'essence-shard-bundle', name: 'Essence Shard Bundle', description: 'A potion that restores 125 Health.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'fortitude-shard', name: 'Fortitude Shard', description: 'A shard that restores 50 Fortitude.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'fortitude-shard-bundle', name: 'Fortitude Shard Bundle', description: 'A shard that restores 50 Fortitude.', slot: 'Consumable', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'elusive-crown', name: 'Elusive Crown', description: 'Become steadfast (immune to slows, stuns, roots, and displacement) and gain a speed buff for 3 seconds.', slot: 'Crown', eternal: null, damage: null, cooldown: 14, mechanics: ['Steadfast', 'Movement Increase', 'Breakout'], isActive: true },
  { slug: 'vitality-crown', name: 'Vitality Crown', description: 'Regain 75 Health over 3 seconds.', slot: 'Crown', eternal: null, damage: null, cooldown: 14, mechanics: ['Heal'], isActive: true },
  { slug: 'resilience-crown', name: 'Resilience Crown', description: 'Temporarily reduce incoming damage.', slot: 'Crown', eternal: null, damage: null, cooldown: 15, mechanics: ['Damage Mitigation'], isActive: true },
  { slug: 'fortitude-crown', name: 'Fortitude Crown', description: 'Repair 2 Fortitude over 4 seconds.', slot: 'Crown', eternal: null, damage: null, cooldown: 12, mechanics: ['Heal'], isActive: true },
  { slug: 'reset-crown', name: 'Reset Crown', description: 'Refresh weapon abilities and Endurance.', slot: 'Crown', eternal: null, damage: null, cooldown: 14, mechanics: ['Reset'], isActive: true },
  { slug: 'dual-axes', name: 'Dual Axes', description: null, slot: 'Weapon', eternal: null, damage: '19 / 19 / 21 / 21', cooldown: 13, mechanics: [], isActive: true },
  { slug: 'bashing-shield', name: 'Bashing Shield', description: null, slot: 'Weapon', eternal: null, damage: '24 / 24 / 28', cooldown: 10, mechanics: [], isActive: true },
  { slug: 'great-sword', name: 'Great Sword', description: null, slot: 'Weapon', eternal: null, damage: '32 / 32', cooldown: 13, mechanics: ['Crushing'], isActive: true },
  { slug: 'bow', name: 'Bow', description: null, slot: 'Weapon', eternal: null, damage: '22', cooldown: 12, mechanics: ['Single-Shot'], isActive: true },
  { slug: 'shurikens', name: 'Shurikens', description: null, slot: 'Weapon', eternal: null, damage: '17', cooldown: 12, mechanics: ['Continuous-Shot'], isActive: true },
  { slug: 'scimitar', name: 'Scimitar', description: null, slot: 'Weapon', eternal: null, damage: '17 / 20 / 20 / 22', cooldown: 10, mechanics: [], isActive: true },
  { slug: 'petal-dance-amulet', name: 'Petal Dance Amulet', description: null, slot: 'Amulet', eternal: 'Dahla', damage: null, cooldown: 16, mechanics: ['Heal', 'AoE', 'Channeled Ability'], isActive: true },
  { slug: 'dancing-blade', name: 'Dancing Blade', description: null, slot: 'Weapon', eternal: 'Dahla', damage: '15 / 15 / 10+10', cooldown: 15, mechanics: [], isActive: true },
  { slug: 'vanish-crown', name: 'Vanish Crown', description: null, slot: 'Crown', eternal: 'Dahla', damage: null, cooldown: 15, mechanics: ['Phased', 'Movement Increase', 'Invisible'], isActive: true },
  { slug: 'throwing-knives', name: 'Throwing Knives', description: null, slot: 'Weapon', eternal: 'Dahla', damage: '14', cooldown: 15, mechanics: ['Continuous-Shot'], isActive: true },
  { slug: 'north-wind-amulet', name: 'North Wind Amulet', description: null, slot: 'Amulet', eternal: 'Irenna', damage: null, cooldown: 16, mechanics: ['Slow', 'Aura'], isActive: true },
  { slug: 'frost-armor-crown', name: 'Frost Armor Crown', description: null, slot: 'Crown', eternal: 'Irenna', damage: null, cooldown: 25, mechanics: ['Armor', 'Channeled Ability', 'Negates Piercing', 'Negates Crushing'], isActive: true },
  { slug: 'icebreaker-mace', name: 'Icebreaker Mace', description: null, slot: 'Weapon', eternal: 'Irenna', damage: '26 / 26', cooldown: 14, mechanics: ['Crushing'], isActive: true },
  { slug: 'sword-caretaker', name: 'Sword "Caretaker"', description: null, slot: 'Weapon', eternal: 'Irenna', damage: '20 / 20 / 23', cooldown: 15, mechanics: ['Slow'], isActive: true },
  { slug: 'suffering-amulet', name: 'Suffering Amulet', description: null, slot: 'Amulet', eternal: 'Edani', damage: null, cooldown: 14, mechanics: ['Aura', 'Damage Increase'], isActive: true },
  { slug: 'pulling-claws', name: 'Pulling Claws', description: null, slot: 'Weapon', eternal: 'Edani', damage: '16 / 16 / 16 / 18', cooldown: 15, mechanics: [], isActive: true },
  { slug: 'outburst-crown', name: 'Outburst Crown', description: null, slot: 'Crown', eternal: 'Edani', damage: '20', cooldown: 15, mechanics: ['Displacement', 'AoE', 'Exhaust', 'Breakout'], isActive: true },
  { slug: 'lunging-hook', name: 'Lunging Hook', description: null, slot: 'Weapon', eternal: 'Edani', damage: '14 / 14 / 12+12', cooldown: 14, mechanics: ['AoE'], isActive: true },
  { slug: 'stalking-amulet', name: 'Stalking Amulet', description: null, slot: 'Amulet', eternal: 'Ravah', damage: null, cooldown: 16, mechanics: ['Damage Increase', 'Stealthed'], isActive: true },
  { slug: 'talonflight-crossbow', name: 'Talonflight Crossbow', description: null, slot: 'Weapon', eternal: 'Ravah', damage: '20 - 40', cooldown: 15, mechanics: ['Charged Attack', 'Piercing'], isActive: true },
  { slug: 'shadowsmoke-crown', name: 'Shadowsmoke Crown', description: null, slot: 'Crown', eternal: 'Ravah', damage: null, cooldown: 18, mechanics: ['Invisible', 'AoE'], isActive: true },
  { slug: 'ringblade', name: 'Ringblade', description: null, slot: 'Weapon', eternal: 'Ravah', damage: '20', cooldown: 12, mechanics: ['Single-Shot', 'Embed'], isActive: true },
  { slug: 'outcast-amulet', name: 'Outcast Amulet', description: null, slot: 'Amulet', eternal: 'Hollow', damage: '10', cooldown: 15, mechanics: ['Single Target', 'Vulnerable'], isActive: true },
  { slug: 'companion-crown', name: 'Companion Crown', description: null, slot: 'Crown', eternal: 'Hollow', damage: '7.0 per 0.5s per Gloomy', cooldown: 16, mechanics: ['Heal', 'Summon', 'Lifesteal'], isActive: true },
  { slug: 'sneklan', name: 'Sneklan', description: null, slot: 'Weapon', eternal: 'Hollow', damage: '18', cooldown: 15, mechanics: ['Underground Attack', 'Pass Through'], isActive: true },
  { slug: 'darkling-staff', name: 'Darkling Staff', description: null, slot: 'Weapon', eternal: 'Hollow', damage: '9 / 9 / 9', cooldown: 14, mechanics: ['Burst-Fire'], isActive: true },
  { slug: 'flamepath-amulet', name: 'Flamepath Amulet', description: null, slot: 'Amulet', eternal: 'Karriv', damage: '12 per 0.5s + 15 DoT', cooldown: 15, mechanics: ['Searing Damage Over Time', 'AoE'], isActive: true },
  { slug: 'forgefire-crown', name: 'Forgefire Crown', description: null, slot: 'Crown', eternal: 'Karriv', damage: null, cooldown: 18, mechanics: ['AoE', 'Damage Mitigation', 'Summon'], isActive: true },
  { slug: 'flaming-lantern', name: 'Flaming Lantern', description: null, slot: 'Weapon', eternal: 'Karriv', damage: '20 / 20 / 20 / 20 / 25 + 15 DoT', cooldown: 15, mechanics: ['Searing Damage Over Time'], isActive: true },
  { slug: 'searing-shovel', name: 'Searing Shovel', description: null, slot: 'Weapon', eternal: 'Karriv', damage: '23 / 23 / 30 + 15 DoT', cooldown: 15, mechanics: ['Searing Damage Over Time'], isActive: true },
  { slug: 'sanctuary-amulet', name: 'Sanctuary Amulet', description: null, slot: 'Amulet', eternal: 'Leodin', damage: null, cooldown: 14, mechanics: ['AoE', 'Steadfast', 'Breakout'], isActive: true },
  { slug: 'radiant-crown', name: 'Radiant Crown', description: null, slot: 'Crown', eternal: 'Leodin', damage: '15-30', cooldown: 20, mechanics: ['Invulnerable', 'Lifesteal', 'AoE', 'Crushing'], isActive: true },
  { slug: 'eclipse-hammer', name: 'Eclipse Hammer', description: null, slot: 'Weapon', eternal: 'Leodin', damage: '20/20/30/30', cooldown: 12, mechanics: [], isActive: true },
  { slug: 'glint-spear', name: 'Glint Spear', description: null, slot: 'Weapon', eternal: 'Leodin', damage: '20-45', cooldown: 14, mechanics: ['Piercing', 'Charged Attack'], isActive: true },
  { slug: 'vortex-amulet', name: 'Vortex Amulet', description: null, slot: 'Amulet', eternal: 'Rynshi', damage: '15', cooldown: 15, mechanics: ['AoE', 'Stun', 'Airborne Attack'], isActive: true },
  { slug: 'wrath-cleaver', name: 'Wrath Cleaver', description: null, slot: 'Weapon', eternal: 'Rynshi', damage: '20 / 20 / 23 / 25', cooldown: 15, mechanics: [], isActive: true },
  { slug: 'blinding-rage-crown', name: 'Blinding Rage Crown', description: null, slot: 'Crown', eternal: 'Rynshi', damage: '22', cooldown: 14, mechanics: ['Blind', 'AoE'], isActive: true },
  { slug: 'fury-bracers', name: 'Fury Bracers', description: null, slot: 'Weapon', eternal: 'Rynshi', damage: '16 / 17 / 17 / 18 / 20', cooldown: 15, mechanics: [], isActive: true },
  { slug: 'audacity-amulet', name: 'Audacity Amulet', description: null, slot: 'Amulet', eternal: 'Vaton', damage: null, cooldown: 14, mechanics: ['Vulnerable', 'Damage Increase'], isActive: true },
  { slug: 'payback-crown', name: 'Payback Crown', description: null, slot: 'Crown', eternal: 'Vaton', damage: null, cooldown: 15, mechanics: ['Damage Return'], isActive: true },
  { slug: 'seeing-eye', name: 'Seeing Eye', description: null, slot: 'Weapon', eternal: 'Vaton', damage: '10 + 15 AoE', cooldown: 13, mechanics: ['Exploding'], isActive: true },
  { slug: 'serpent-staff', name: 'Serpent Staff', description: null, slot: 'Weapon', eternal: 'Vaton', damage: '20 / 20 / 18+18', cooldown: 15, mechanics: [], isActive: true },
  { slug: 'voltaic-amulet', name: 'Voltaic Amulet', description: null, slot: 'Amulet', eternal: 'Grimwold', damage: null, cooldown: 14, mechanics: ['Build', 'Block'], isActive: true },
  { slug: 'oscillating-crown', name: 'Oscillating Crown', description: null, slot: 'Crown', eternal: 'Grimwold', damage: null, cooldown: 18, mechanics: ['Teleport', 'Heal', 'Breakout'], isActive: true },
  { slug: 'strange-device', name: 'Strange Device', description: null, slot: 'Weapon', eternal: 'Grimwold', damage: '5-12 per 0.3s', cooldown: 15, mechanics: ['Channeled Attack', 'Soft Target', 'Overheat'], isActive: true },
  { slug: 'charged-rings', name: 'Charged Rings', description: null, slot: 'Weapon', eternal: 'Grimwold', damage: '23-38', cooldown: 15, mechanics: ['Single-Shot', 'Charged Attack', 'Stun'], isActive: true },
  { slug: 'run-free-amulet', name: 'Run Free Amulet', description: null, slot: 'Amulet', eternal: 'Tsu\'bo', damage: '20', cooldown: 15, mechanics: ['Phased', 'Pass Through', 'Steadfast', 'Breakout'], isActive: true },
  { slug: 'ripper-blades', name: 'Ripper Blades', description: null, slot: 'Weapon', eternal: 'Tsu\'bo', damage: '10', cooldown: 14, mechanics: [], isActive: true },
  { slug: 'boom-chakas', name: 'Boom-Chakas', description: null, slot: 'Weapon', eternal: 'Tsu\'bo', damage: '15', cooldown: 15, mechanics: ['Charged Attack', 'Exploding'], isActive: true },
  { slug: 'forefather-crown', name: 'Forefather Crown', description: null, slot: 'Crown', eternal: 'Tsu\'bo', damage: '5 + 10 DoT', cooldown: 18, mechanics: ['Summon'], isActive: true },
  { slug: 'correction-amulet', name: 'Correction Amulet', description: null, slot: 'Amulet', eternal: 'Penelope', damage: '15', cooldown: 15, mechanics: ['AoE', 'Tether'], isActive: true },
  { slug: 'sparkle-crown', name: 'Sparkle Crown', description: null, slot: 'Crown', eternal: 'Penelope', damage: '15', cooldown: 15, mechanics: ['AoE', 'Blind', 'Airborne Attack'], isActive: true },
  { slug: 'looking-glass', name: 'Looking Glass', description: null, slot: 'Weapon', eternal: 'Penelope', damage: '5', cooldown: 12, mechanics: ['Continuous-Shot', 'Cooldown Reduction'], isActive: true },
  { slug: 'porcelain-parasol', name: 'Porcelain Parasol', description: null, slot: 'Weapon', eternal: 'Penelope', damage: '5 per shard', cooldown: 15, mechanics: [], isActive: true },
  { slug: 'full-heal', name: 'Full Heal', description: 'Channel for 2.5 seconds to heal yourself to full.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'last-wish', name: 'Last Wish', description: 'If you are knocked down while this ability is active, you become Phased and Revive with 100 health. Lasts 7 seconds.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'mending-hands', name: 'Mending Hands', description: 'Damage dealt to you is converted into healing. Lasts 2 seconds and Silences your abilities.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'redrop', name: 'Redrop', description: 'Allows you to redrop at anytime on the map, leave a temporary portal behind for players to follow', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'teleport-to-teammate', name: 'Teleport to teammate', description: 'Teleports yourself to a selected teammate.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'refill-consumables', name: 'Refill Consumables', description: '*TEMP* Refills consumables to the current allowed maximum', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'rescue', name: 'Rescue', description: 'Teleport a downed teammate to your position and Revive them with 100 health.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'self-revive', name: 'Self Revive', description: 'Channel for 2 seconds when knocked down to pick yourself back up with 100 health', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'summon-shrine', name: 'Summon Shrine', description: 'Summon a Shrine. Your team can purchase items and resurrect fallen allies here. Lasts 30 seconds.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: true },
  { slug: 'teleport-team', name: 'Teleport Team', description: 'Teleports your team to your location', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'transform-item', name: 'Transform Item', description: 'Transform an item on the ground to an equivalent eternal item', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'upgrade-item', name: 'Upgrade Item', description: 'Upgrade an item in your inventory', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
  { slug: 'vision-pulse', name: 'Vision Pulse', description: 'Temporarily give your team vision of enemy players on the map.', slot: 'Anchor', eternal: null, damage: null, cooldown: null, mechanics: [], isActive: false },
];

export const items = itemData.map((item) => ({
  ...item,
  iconUrl: itemIcons[`../../assets/items/${item.slug}/icon.webp`],
}));

export const itemSlots = [...new Set(items.map((item) => item.slot))];

export const itemMechanics = [...new Set(items.flatMap((item) => item.mechanics))].sort();
