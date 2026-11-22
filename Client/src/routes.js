import { Layout } from './components/layout/Layout';
import { LayoutFallback } from './components/layout/LayoutFallback';
import { ErrorPage } from './pages/errors/ErrorPage';

// Each page is its own chunk, which the router fetches before it shows the page. The fallback is
// Layout without its footer, so the header is up while the first page's chunk loads.
// The pathless route catches a page's errors inside Layout, so the header and footer stay up.
export const routes = [
  {
    Component: Layout,
    HydrateFallback: LayoutFallback,
    ErrorBoundary: ErrorPage,
    children: [
      {
        ErrorBoundary: ErrorPage,
        children: [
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
            path: 'explore',
            lazy: { Component: async () => (await import('./pages/explore/ExplorePage')).ExplorePage },
          },
          {
            path: 'explore/items',
            lazy: { Component: async () => (await import('./pages/items/ItemsPage')).ItemsPage },
          },
          {
            path: 'explore/maps',
            lazy: { Component: async () => (await import('./pages/explore/MapsPage')).MapsPage },
          },
          {
            path: 'explore/monsters',
            lazy: { Component: async () => (await import('./pages/explore/MonstersPage')).MonstersPage },
          },
          {
            path: 'explore/terminology',
            lazy: { Component: async () => (await import('./pages/explore/TerminologyPage')).TerminologyPage },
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
            path: 'builds/:slug',
            lazy: { Component: async () => (await import('./pages/builds/BuildPage')).BuildPage },
          },
          {
            path: 'news',
            lazy: { Component: async () => (await import('./pages/news/NewsPage')).NewsPage },
          },
          {
            path: 'clips',
            lazy: { Component: async () => (await import('./pages/clips/ClipsPage')).ClipsPage },
          },
          {
            path: 'clips/new',
            lazy: { Component: async () => (await import('./pages/clips/NewClipPage')).NewClipPage },
          },
          {
            path: 'news/new',
            lazy: { Component: async () => (await import('./pages/news/NewNewsArticlePage')).NewNewsArticlePage },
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
            path: 'guides/:slug',
            lazy: { Component: async () => (await import('./pages/guides/GuidePage')).GuidePage },
          },
          {
            path: 'profile',
            lazy: { Component: async () => (await import('./pages/users/ProfilePage')).ProfilePage },
          },
          {
            path: 'users/:id',
            lazy: { Component: async () => (await import('./pages/users/UserPage')).UserPage },
          },
          {
            path: 'reports',
            lazy: { Component: async () => (await import('./pages/reports/ReportsPage')).ReportsPage },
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
