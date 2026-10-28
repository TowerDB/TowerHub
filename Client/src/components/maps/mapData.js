// Icons are looked up by file name. Vite needs the glob spelled out at build time.
const icons = import.meta.glob('../../assets/map/icons/*.webp', {
  eager: true,
  import: 'default',
});

const entries = [
  { file: 'Quest', name: 'Quest', description: 'A quest that grants rare loot if you complete the challenge.' },
  { file: 'Destroyer', name: 'Destroyer', description: 'Invulnerable monsters that respond to movement and will pursue any echoes or eternals in their line of sight.' },
  { file: 'Beacon_Available', name: 'Beacon (Unclaimed)', description: 'A beacon that nobody holds yet.' },
  { file: 'Beacon_Claimed', name: 'Beacon (Claimed)', description: 'A beacon that is currently claimed by another team.' },
  { file: 'Beacon_Contested', name: 'Beacon (Contested)', description: 'A beacon that is being contested by 2 or more teams.' },
  { file: 'Portal_Unlocked', name: 'Portal (Unlocked)', description: 'Transports characters to another nearby position on the map.' },
  { file: 'Portal_Locked', name: 'Portal (Locked)', description: 'A locked portal.' },
  { file: 'Gateway_Unlocked', name: 'Gateway (Unlocked)', description: 'A long distance teleporter.' },
  { file: 'Gateway_Locked', name: 'Gateway (Locked)', description: 'A locked gateway.' },
  { file: 'Bridge_Unlocked', name: 'Bridge (Unlocked)', description: 'A teleporter that allows you to cross over to another nearby area.' },
  { file: 'Bridge_Locked', name: 'Bridge (Locked)', description: 'A locked bridge.' },
  { file: 'Key', name: 'Key', description: 'A key that opens a treasure room.' },
  { file: 'Key_Room', name: 'Key Room', description: 'A treasure room that is opened with a key.' },
  { file: 'Shrine', name: 'Shrine', description: 'A shrine that can be used to purchase items.' },
  { file: 'Challenge_Rift', name: 'Challenge Rift', description: 'A rift that allows you to challenge opponents to a deathmatch. The winner ascends without claiming a beacon.' },
  { file: 'Memory_Rift', name: 'Memory Rift', description: 'A rift that takes place in a forgotten memory. Contains valuable loot.' },
];

export const mapLegend = entries.map((entry) => ({
  ...entry,
  icon: icons[`../../assets/map/icons/${entry.file}.webp`],
}));

const floorImages = import.meta.glob('../../assets/map/Map_Floor*.webp', {
  eager: true,
  import: 'default',
  query: '?no-inline',
});

export const mapFloors = [1, 2, 3, 4].map((floor) => ({
  floor,
  label: `Floor ${floor}`,
  image: Object.entries(floorImages).find(([path]) => path.includes(`Map_Floor${floor}.webp`))?.[1],
}));
