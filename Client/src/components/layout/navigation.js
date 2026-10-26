const comingSoonPages = {
  'featured-builds': {
    title: 'Featured Builds',
    section: 'Builds',
    description: 'Editor-selected featured builds are planned for TowerHub.',
  },
  'build-tool': {
    title: 'Build Tool',
    section: 'Tools',
    description: 'The Build Tool is planned for TowerHub.',
    status: 'Planned',
  },
  'monsters': {
    title: 'Monsters',
    section: 'Wiki',
    description: 'The Monsters wiki is planned for TowerHub.',
  },
  'maps': {
    title: 'Maps',
    section: 'Wiki',
    description: 'The Maps wiki is planned for TowerHub.',
  },
  'mechanics': {
    title: 'Mechanics',
    section: 'Wiki',
    description: 'The Mechanics wiki is planned for TowerHub.',
  },
  'terminology': {
    title: 'Terminology',
    section: 'Wiki',
    description: 'The Terminology wiki is planned for TowerHub.',
  },
  'creator-kit': {
    title: 'Creator Kit',
    section: 'Resources',
    description: 'The Creator Kit is planned for TowerHub.',
  },
  'servers': {
    title: 'Arkheron Servers',
    section: 'Resources',
    description: 'Arkheron server information is planned for TowerHub.',
  },
  'socials': {
    title: 'Arkheron Socials',
    section: 'Resources',
    description: 'Arkheron social links are planned for TowerHub.',
  },
  'community-creators': {
    title: 'Community Creators',
    section: 'Resources',
    description: 'Community creator resources are planned for TowerHub.',
  },
};

const comingSoonPath = (slug) => `/coming-soon/${slug}`;

export const sectionPages = {
  tools: {
    title: 'Tools',
    description: 'Tools and utilities for planning your next run in Arkheron.',
    items: [
      { label: 'Build Tool', to: comingSoonPath('build-tool'), status: 'Planned' },
    ],
  },
  wiki: {
    title: 'Wiki',
    description: 'Reference pages for the world, systems, and terminology of Arkheron.',
    items: [
      { label: 'Items', to: '/items' },
      { label: 'Monsters', to: comingSoonPath('monsters'), status: 'Coming soon' },
      { label: 'Maps', to: comingSoonPath('maps'), status: 'Coming soon' },
      { label: 'Mechanics', to: comingSoonPath('mechanics'), status: 'Coming soon' },
      { label: 'Terminology', to: comingSoonPath('terminology'), status: 'Coming soon' },
    ],
  },
  resources: {
    title: 'Resources',
    description: 'Useful links and community resources for Arkheron.',
    items: [
      { label: 'Creator Kit', to: comingSoonPath('creator-kit'), status: 'Coming soon' },
      { label: 'Arkheron Servers', to: comingSoonPath('servers'), status: 'Coming soon' },
      { label: 'Arkheron Socials', to: comingSoonPath('socials'), status: 'Coming soon' },
      { label: 'Community Resources', href: 'https://discord.gg/XxHMzADqUE' },
      { label: 'Community Creators', to: comingSoonPath('community-creators'), status: 'Coming soon' },
    ],
  },
};

export const comingSoonPagesBySlug = comingSoonPages;

export const navigationSections = [
  {
    key: 'guides',
    label: 'Guides',
    to: '/guides',
    groups: [
      {
        title: 'Guide categories',
        items: [
          { label: 'General Gameplay', to: '/guides?category=General' },
          { label: 'Eternal Guides', to: '/guides?category=Eternal' },
        ],
      },
    ],
  },
  {
    key: 'builds',
    label: 'Builds',
    to: '/builds',
    groups: [
      {
        title: 'Builds',
        items: [
          { label: 'All Builds', to: '/builds', description: 'Full directory' },
          { label: 'Featured Builds', to: comingSoonPath('featured-builds'), status: 'Coming soon' },
        ],
      },
    ],
  },
  {
    key: 'eternals',
    label: 'Eternals',
    to: '/eternals',
    groups: [
      {
        title: 'Eternals',
        items: [{ label: 'All Eternals', to: '/eternals', description: 'Grid directory' }],
        showEternals: true,
      },
    ],
  },
  {
    key: 'tools',
    label: 'Tools',
    to: '/tools',
    groups: [{ title: 'Tools', items: sectionPages.tools.items }],
  },
  {
    key: 'wiki',
    label: 'Wiki',
    to: '/wiki',
    groups: [{ title: 'Wiki', items: sectionPages.wiki.items }],
  },
  {
    key: 'resources',
    label: 'Resources',
    to: '/resources',
    groups: [{ title: 'Resources', items: sectionPages.resources.items }],
  },
  {
    key: 'news',
    label: 'News',
    to: '/news',
    groups: [
      {
        title: 'News',
        items: [
          { label: 'All News', to: '/news' },
          { label: 'Game Updates', to: '/news?category=Announcement' },
          { label: 'Patch Notes', to: '/news?category=PatchNotes' },
          { label: 'TowerHub Updates', to: '/news?category=News' },
        ],
      },
    ],
  },
];
