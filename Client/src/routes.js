import { Layout } from './components/layout/Layout';
import { comingSoonPagesByPath } from './components/layout/navigation';
import { ErrorPage } from './pages/errors/ErrorPage';

const comingSoonRoutes = Object.keys(comingSoonPagesByPath).map((path) => ({
  path: path.slice(1),
  lazy: { Component: async () => (await import('./pages/hubs/ComingSoonPage')).ComingSoonPage },
}));

// Each page is its own chunk, which the router fetches before it shows the page. Layout is also
// the fallback, so the header and footer are up while the first page's chunk loads.
// The pathless route catches a page's errors inside Layout, so the header and footer stay up.
export const routes = [
  {
    Component: Layout,
    HydrateFallback: Layout,
    ErrorBoundary: ErrorPage,
    children: [
      {
        ErrorBoundary: ErrorPage,
        children: [
          ...comingSoonRoutes,
          {
            index: true,
            lazy: { Component: async () => (await import('./pages/home/HomePage')).HomePage },
          },
          {
            path: 'eternals',
            lazy: { Component: async () => (await import('./pages/eternals/EternalsPage')).EternalsPage },
          },
          {
            path: 'eternals/:slug',
            lazy: { Component: async () => (await import('./pages/eternals/EternalPage')).EternalPage },
          },
          {
            path: 'items',
            lazy: { Component: async () => (await import('./pages/items/ItemsPage')).ItemsPage },
          },
          {
            path: 'items/:slug',
            lazy: { Component: async () => (await import('./pages/items/ItemPage')).ItemPage },
          },
          {
            path: 'builds',
            lazy: { Component: async () => (await import('./pages/builds/BuildsPage')).BuildsPage },
          },
          {
            path: 'builds/new',
            lazy: { Component: async () => (await import('./pages/builds/NewBuildPage')).NewBuildPage },
          },
          {
            path: 'builds/:id',
            lazy: { Component: async () => (await import('./pages/builds/BuildPage')).BuildPage },
          },
          {
            path: 'news',
            lazy: { Component: async () => (await import('./pages/news/NewsPage')).NewsPage },
          },
          {
            path: 'tools',
            lazy: { Component: async () => (await import('./pages/hubs/SectionHubPage')).SectionHubPage },
          },
          {
            path: 'wiki',
            lazy: { Component: async () => (await import('./pages/hubs/SectionHubPage')).SectionHubPage },
          },
          {
            path: 'resources',
            lazy: { Component: async () => (await import('./pages/hubs/SectionHubPage')).SectionHubPage },
          },
          {
            path: 'news/:slug',
            lazy: { Component: async () => (await import('./pages/news/NewsArticlePage')).NewsArticlePage },
          },
          {
            path: 'guides',
            lazy: { Component: async () => (await import('./pages/guides/GuidesPage')).GuidesPage },
          },
          {
            path: 'guides/new',
            lazy: { Component: async () => (await import('./pages/guides/NewGuidePage')).NewGuidePage },
          },
          {
            path: 'guides/:id',
            lazy: { Component: async () => (await import('./pages/guides/GuidePage')).GuidePage },
          },
          {
            path: 'profile',
            lazy: { Component: async () => (await import('./pages/profile/ProfilePage')).ProfilePage },
          },
          {
            path: 'users/:id',
            lazy: { Component: async () => (await import('./pages/users/UserPage')).UserPage },
          },
          {
            path: 'draft',
            lazy: { Component: async () => (await import('./pages/draft/DraftPage')).DraftPage },
          },
          {
            path: 'privacy',
            lazy: {
              Component: async () => (await import('./pages/privacy/PrivacyPolicyPage')).PrivacyPolicyPage,
            },
          },
          {
            path: '*',
            lazy: { Component: async () => (await import('./pages/errors/NotFoundPage')).NotFoundPage },
          },
        ],
      },
    ],
  },
];
