import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { HomePage } from './HomePage';

const article = {
  slug: 'patch-0-23',
  category: 'PatchNotes',
  title: 'Patch 0.23',
  summary: 'What changed.',
  author: 'Arkheron Official',
  publishedAt: '2026-10-15T09:00:00Z',
  imageUrl: null,
};

const guide = {
  id: 1,
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  author: 'Ravah',
  eternal: { slug: 'ravah', name: 'Ravah' },
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
};

const build = {
  id: 1,
  name: 'Shadow Hunter',
  author: 'Ravah',
  tags: ['Nuker'],
  publishedAt: '2026-10-15T09:00:00Z',
  items: [],
  setBonuses: [],
};

// jsdom has no matchMedia. This answers every media query the same way.
function stubScreen(isDesktop) {
  vi.stubGlobal('matchMedia', (query) => ({
    matches: isDesktop,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderPage({ isDesktop = true } = {}) {
  stubScreen(isDesktop);
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve(Response.json(
    url.startsWith('/api/news')
      ? { items: [article], total: 1 }
      : url.startsWith('/api/guides')
        ? { items: [guide], total: 1 }
        : { items: [build], total: 1 },
  ))));
  render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>
          <HomePage />
        </MemoryRouter>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('HomePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens with a hero headline', () => {
    renderPage();

    const hero = screen.getByRole('region', { name: 'Master Arkheron. Build your strategy.' });
    expect(within(hero).getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('shows the guides, then the builds, then the news under the hero', () => {
    renderPage();

    expect(screen.getAllByRole('region')[0]).toHaveAccessibleName('Master Arkheron. Build your strategy.');
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['Featured Guides', 'Featured Builds', 'Latest News', 'Explore more on TowerHub']);
  });

  it('ends with cards for what else TowerHub offers', () => {
    renderPage();

    const explore = screen.getByRole('region', { name: 'Explore more on TowerHub' });
    const draft = within(explore).getByRole('heading', { name: 'Draft tool' }).closest('li');
    expect(within(draft).getByText('Coming soon')).toBeInTheDocument();
    expect(within(draft).queryByRole('link')).not.toBeInTheDocument();
    const discord = within(explore).getByRole('link', { name: /Join our Discord/ });
    expect(discord).toHaveAttribute('href', 'https://discord.gg/XxHMzADqUE');
    expect(discord).toHaveAttribute('target', '_blank');
  });

  it.each([
    ['Featured Guides', 'guides', 'trending', 'Ravah 101', '/guides?sort=trending'],
    ['Featured Builds', 'builds', 'trending', 'Shadow Hunter', '/builds?sort=trending'],
    ['Latest News', 'news', 'latest', 'Patch 0.23', '/news'],
  ])('shows five in %s, from the %s sorted by %s', async (title, resource, sort, first, viewAll) => {
    renderPage();

    const feed = screen.getByRole('region', { name: title });
    expect(await within(feed).findByRole('heading', { name: first })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(`/api/${resource}?sort=${sort}&pageSize=5`, expect.anything());
    expect(within(feed).getByRole('link', { name: 'View all' })).toHaveAttribute('href', viewAll);
  });

  it('asks for only three in each feed on a phone, which shows no more', () => {
    renderPage({ isDesktop: false });

    expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual([
      '/api/builds?sort=trending&pageSize=3',
      '/api/guides?sort=trending&pageSize=3',
      '/api/news?sort=latest&pageSize=3',
    ]);
  });

  it('offers no top sort for the news, which has no ratings', () => {
    renderPage();

    const sorts = within(screen.getByRole('region', { name: 'Latest News' })).getByRole('group', { name: 'Sort' });
    expect(within(sorts).getAllByRole('button').map((button) => button.textContent)).toEqual(['Latest', 'Trending']);
  });
});
