import NorthEastIcon from '@mui/icons-material/NorthEast';
import { createElement } from 'react';
import beaconIcon from '../../assets/map/icons/Beacon_Claimed.webp';
import destroyerIcon from '../../assets/map/icons/Destroyer.webp';
import portalIcon from '../../assets/map/icons/Portal_Unlocked.webp';
import shrineIcon from '../../assets/map/icons/Shrine.webp';
import { api } from '../../utilities/api/api';
import { getEternalIcon, getItemIcon } from '../../utilities/game/gameArt';

const trendingBuildCount = 3;
// Marks a link that leaves the site. createElement, since this file has no JSX.
const externalMark = createElement(NorthEastIcon, { fontSize: 'inherit' });

// Ranked, each with its crown, since a build has no one eternal.
async function loadTrendingBuilds(signal) {
  const { items } = await api.builds.list({ sort: 'trending', pageSize: trendingBuildCount }, signal);
  return items.map((build, index) => ({
    label: build.name,
    to: `/builds/${build.id}`,
    icon: getItemIcon(build.items[0]?.slug) ?? null,
    startAdornment: index + 1,
  }));
}

// App level navigation. Each section is a column of its header menu. A section with load(signal)
// loads its links the first time its menu opens, with count skeleton rows until then. A link's
// icon isPortrait when it's an eternal's full-body icon, which IconTile crops. A link may have a
// startAdornment before its icon and an endAdornment after its label, each any React node. A link
// with isComingSoon is disabled and marked with an info icon.
export const navigationLinks = [
  {
    label: 'Eternals',
    to: '/eternals',
    sections: [
      {
        title: null,
        links: [
          {
            label: 'Dahla',
            to: '/eternals/dahla',
            icon: getEternalIcon('dahla'),
            isPortrait: true,
          },
          {
            label: 'Edani',
            to: '/eternals/edani',
            icon: getEternalIcon('edani'),
            isPortrait: true,
          },
          {
            label: 'Grimwold',
            to: '/eternals/grimwold',
            icon: getEternalIcon('grimwold'),
            isPortrait: true,
          },
          {
            label: 'Hollow',
            to: '/eternals/hollow',
            icon: getEternalIcon('hollow'),
            isPortrait: true,
          },
        ],
      },
      {
        title: null,
        links: [
          {
            label: 'Irenna',
            to: '/eternals/irenna',
            icon: getEternalIcon('irenna'),
            isPortrait: true,
          },
          {
            label: 'Karriv',
            to: '/eternals/karriv',
            icon: getEternalIcon('karriv'),
            isPortrait: true,
          },
          {
            label: 'Leodin',
            to: '/eternals/leodin',
            icon: getEternalIcon('leodin'),
            isPortrait: true,
          },
          {
            label: 'Penelope',
            to: '/eternals/penelope',
            icon: getEternalIcon('penelope'),
            isPortrait: true,
          },
        ],
      },
      {
        title: null,
        links: [
          {
            label: 'Ravah',
            to: '/eternals/ravah',
            icon: getEternalIcon('ravah'),
            isPortrait: true,
          },
          {
            label: 'Rynshi',
            to: '/eternals/rynshi',
            icon: getEternalIcon('rynshi'),
            isPortrait: true,
          },
          {
            label: 'Tsu\'bo',
            to: '/eternals/tsubo',
            icon: getEternalIcon('tsubo'),
            isPortrait: true,
          },
          {
            label: 'Vaton',
            to: '/eternals/vaton',
            icon: getEternalIcon('vaton'),
            isPortrait: true,
          },
        ],
      },
    ],
  },
  {
    label: 'Builds',
    to: '/builds',
    sections: [
      {
        title: null,
        links: [
          {
            label: 'Browse Builds',
            to: '/builds',
            icon: null,
          },
        ],
      },
      {
        title: 'Trending Builds',
        count: trendingBuildCount,
        load: loadTrendingBuilds,
      },
    ],
  },
  {
    label: 'Guides',
    to: '/guides',
    sections: [
      {
        title: null,
        links: [
          {
            label: 'General Gameplay',
            to: '/guides?category=general',
            icon: null,
          },
          {
            label: 'Eternal Guides',
            to: '/guides?category=eternal',
            icon: null,
          },
          {
            label: 'Shattered Guides',
            to: '/guides?category=shattered',
            icon: null,
            isComingSoon: true,
          },
          {
            label: 'Community Guides',
            to: '/guides?category=community',
            icon: null,
            isComingSoon: true,
          },
        ],
      },
    ],
  },
  {
    label: 'Explore',
    to: '/explore',
    sections: [
      {
        title: 'Database',
        links: [
          {
            label: 'Items',
            to: '/explore/items',
            icon: shrineIcon,
          },
          {
            label: 'Monsters',
            to: '/explore/monsters',
            icon: destroyerIcon,
            isComingSoon: true,
          },
          {
            label: 'Maps',
            to: '/explore/maps',
            icon: portalIcon,
          },
          {
            label: 'Terminology',
            to: '/explore/terminology',
            icon: beaconIcon,
            isComingSoon: true,
          },
        ],
      },
      {
        title: 'Tools',
        links: [
          {
            label: 'Browse Tools',
            to: '/explore/tools',
            icon: null,
            isComingSoon: true,
          },
        ],
      },
      {
        title: 'Community & Resources',
        links: [
          {
            label: 'Creator Kit',
            to: 'TBD',
            icon: null,
            isComingSoon: true,
          },
          {
            label: 'Join our Discord',
            to: 'https://discord.gg/XxHMzADqUE',
            icon: null,
            endAdornment: externalMark,
          },
        ],
      },
    ],
  },
  {
    label: 'News',
    to: '/news',
    sections: [
      {
        title: null,
        links: [
          {
            label: 'Game Updates',
            to: '/news?category=Announcement',
            icon: null,
          },
          {
            label: 'Patch Notes',
            to: '/news?category=PatchNotes',
            icon: null,
          },
          {
            label: 'TowerHub Updates',
            to: '/news?category=News',
            icon: null,
          },
          {
            label: 'Events',
            to: 'TBD',
            icon: null,
            isComingSoon: true,
          },
        ],
      },
    ],
  },
];
