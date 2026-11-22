import NorthEastIcon from '@mui/icons-material/NorthEast';
import { createElement } from 'react';
import beaconIcon from '../../assets/map/icons/Beacon_Claimed.webp';
import destroyerIcon from '../../assets/map/icons/Destroyer.webp';
import portalIcon from '../../assets/map/icons/Portal_Unlocked.webp';
import shrineIcon from '../../assets/map/icons/Shrine.webp';
import { api } from '../../utilities/api/api';
import { getItemIcon, getSetBonusIcon } from '../../utilities/game/gameArt';

const trendingBuildCount = 3;
const eternalsPerColumn = 4;
// Marks a link that leaves the site. createElement, since this file has no JSX.
const externalMark = createElement(NorthEastIcon, { fontSize: 'inherit' });

// Ranked, each with its crown, since a build has no one eternal.
async function loadTrendingBuilds(signal) {
  const { items } = await api.builds.list({ sort: 'trending', pageSize: trendingBuildCount }, signal);
  return items.map((build, index) => ({
    label: build.name,
    to: `/builds/${build.slug}`,
    icon: getItemIcon(build.items[0]?.slug) ?? null,
    startAdornment: index + 1,
  }));
}

// From the game data, so an eternal shows up once it's imported. Takes useAppContext's value and
// keeps the API's order, by name.
function getEternalSections({ eternals, isLoading }) {
  const links = (eternals ?? []).map((eternal) => ({
    label: eternal.name,
    to: `/eternals/${eternal.slug}`,
    icon: getSetBonusIcon(eternal.slug),
    iconZoom: 1.5,
  }));
  const columnCount = Math.ceil(links.length / eternalsPerColumn);

  return isLoading
    ? [{ title: null, count: eternalsPerColumn, isLoading: true }]
    : Array.from({ length: columnCount }, (_, index) => ({
        title: null,
        links: links.slice(index * eternalsPerColumn, (index + 1) * eternalsPerColumn),
      }));
}

export const navigationLinks = [
  {
    label: 'Eternals',
    to: '/eternals',
    getSections: getEternalSections,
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
            label: 'Community Guides',
            to: '/guides?category=community',
            icon: null,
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
            label: 'Clip of the Week',
            to: '/clips',
            icon: null,
          },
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
