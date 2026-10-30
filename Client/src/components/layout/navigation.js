import NorthEastIcon from '@mui/icons-material/NorthEast';
import { createElement } from 'react';
import beaconIcon from '../../assets/map/icons/Beacon_Claimed.webp';
import destroyerIcon from '../../assets/map/icons/Destroyer.webp';
import portalIcon from '../../assets/map/icons/Portal_Unlocked.webp';
import shrineIcon from '../../assets/map/icons/Shrine.webp';
import { api } from '../../utilities/api/api';
import { getItemIcon, getSetBonusIcon } from '../../utilities/game/gameArt';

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
            icon: getSetBonusIcon('dahla'),
            iconZoom: 1.5,
          },
          {
            label: 'Edani',
            to: '/eternals/edani',
            icon: getSetBonusIcon('edani'),
            iconZoom: 1.5,
          },
          {
            label: 'Grimwold',
            to: '/eternals/grimwold',
            icon: getSetBonusIcon('grimwold'),
            iconZoom: 1.5,
          },
          {
            label: 'Hollow',
            to: '/eternals/hollow',
            icon: getSetBonusIcon('hollow'),
            iconZoom: 1.5,
          },
        ],
      },
      {
        title: null,
        links: [
          {
            label: 'Irenna',
            to: '/eternals/irenna',
            icon: getSetBonusIcon('irenna'),
            iconZoom: 1.5,
          },
          {
            label: 'Karriv',
            to: '/eternals/karriv',
            icon: getSetBonusIcon('karriv'),
            iconZoom: 1.5,
          },
          {
            label: 'Leodin',
            to: '/eternals/leodin',
            icon: getSetBonusIcon('leodin'),
            iconZoom: 1.5,
          },
          {
            label: 'Penelope',
            to: '/eternals/penelope',
            icon: getSetBonusIcon('penelope'),
            iconZoom: 1.5,
          },
        ],
      },
      {
        title: null,
        links: [
          {
            label: 'Ravah',
            to: '/eternals/ravah',
            icon: getSetBonusIcon('ravah'),
            iconZoom: 1.5,
          },
          {
            label: 'Rynshi',
            to: '/eternals/rynshi',
            icon: getSetBonusIcon('rynshi'),
            iconZoom: 1.5,
          },
          {
            label: 'Tsu\'bo',
            to: '/eternals/tsubo',
            icon: getSetBonusIcon('tsubo'),
            iconZoom: 1.5,
          },
          {
            label: 'Vaton',
            to: '/eternals/vaton',
            icon: getSetBonusIcon('vaton'),
            iconZoom: 1.5,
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
            iconZoom: 0.7,
          },
          {
            label: 'Monsters',
            to: '/explore/monsters',
            icon: destroyerIcon,
            iconZoom: 0.7,
            isComingSoon: true,
          },
          {
            label: 'Maps',
            to: '/explore/maps',
            icon: portalIcon,
            iconZoom: 0.7,
          },
          {
            label: 'Terminology',
            to: '/explore/terminology',
            icon: beaconIcon,
            iconZoom: 0.7,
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
