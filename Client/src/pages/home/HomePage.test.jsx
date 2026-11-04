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

    const hero = screen.getByRole('region', { name: 'What you build Is what defines you' });
    expect(within(hero).getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('shows the news, then the builds, then the guides under the hero', () => {
    renderPage();

    expect(screen.getAllByRole('region')[0]).toHaveAccessibleName('What you build Is what defines you');
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['Latest News', 'Latest Builds', 'Latest Guides']);
  });

  it.each([
    ['Latest News', 'news', 'Patch 0.23'],
    ['Latest Builds', 'builds', 'Shadow Hunter'],
    ['Latest Guides', 'guides', 'Ravah 101'],
  ])('shows the four latest in %s, from the %s', async (title, resource, first) => {
    renderPage();

    const feed = screen.getByRole('region', { name: title });
    expect(await within(feed).findByRole('heading', { name: first })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(`/api/${resource}?sort=latest&pageSize=4`, expect.anything());
    expect(within(feed).getByRole('link', { name: 'View all' })).toHaveAttribute('href', `/${resource}`);
  });

  it('asks for only three in each feed on a phone, which shows no more', () => {
    renderPage({ isDesktop: false });

    expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual([
      '/api/builds?sort=latest&pageSize=5',
      '/api/guides?sort=latest&pageSize=5',
      '/api/news?sort=latest&pageSize=5',
    ]);
  });

  it('links to install the Discord bot with its slash commands scope', () => {
    renderPage();

    const href = new URL(screen.getByRole('link', { name: 'Add our bot to your server!' }).href);
    expect(href.origin + href.pathname).toBe('https://discord.com/oauth2/authorize');
    expect(href.searchParams.get('scope')).toBe('bot applications.commands');
    expect(href.searchParams.get('permissions')).toBe('274877926400');
  });

  it('offers no top sort for the news, which has no ratings', () => {
    renderPage();

    const sorts = within(screen.getByRole('region', { name: 'Latest News' })).getByRole('group', { name: 'Sort' });
    expect(within(sorts).getAllByRole('button').map((button) => button.textContent)).toEqual(['Latest', 'Trending']);
  });
});
