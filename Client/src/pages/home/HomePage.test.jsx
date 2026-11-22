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

const towerHubArticle = {
  slug: 'welcome-to-towerhub',
  category: 'News',
  title: 'Welcome to TowerHub',
  summary: 'Guides, builds and clips in one place.',
  author: 'TowerHub Official',
  publishedAt: '2026-10-20T09:00:00Z',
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

const clip = {
  id: 9,
  title: 'Locked In',
  platform: 'Twitch',
  videoId: 'PolishedComfortableCaribouPanicBasket-LucY_E_1zpr_Mqcj',
  submitterId: 4,
  submitter: 'Ravah',
  submitterRole: 'User',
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

// The featured clip is null when no clip of last week's round got a like, which the API answers
// with no content. TowerHub's own news, the News category, takes its place, and `towerHubNews` is
// what that category holds.
function renderPage({ isDesktop = true, featured = clip, towerHubNews = [towerHubArticle] } = {}) {
  stubScreen(isDesktop);
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve(
    url === '/api/clips/featured'
      ? (featured ? Response.json(featured) : new Response(null, { status: 204 }))
      : Response.json(
          url === '/api/news?category=News&pageSize=1'
            ? { items: towerHubNews, total: towerHubNews.length }
            : url.startsWith('/api/news')
              ? { items: [article], total: 1 }
              : url.startsWith('/api/guides')
                ? { items: [guide], total: 1 }
                : { items: [build], total: 1 },
        ),
  )));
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

  it('shows the clip and the news, then the builds, then the guides under the hero', () => {
    renderPage();

    expect(screen.getAllByRole('region')[0]).toHaveAccessibleName('What you build Is what defines you');
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['Featured clip', 'Latest News', 'Latest Builds', 'Latest Guides']);
  });

  it.each([
    ['Latest News', 'news', 'Patch 0.23', 5],
    ['Latest Builds', 'builds', 'Shadow Hunter', 4],
    ['Latest Guides', 'guides', 'Ravah 101', 4],
  ])('shows the latest in %s, from the %s', async (title, resource, first, size) => {
    renderPage();

    const feed = screen.getByRole('region', { name: title });
    expect(await within(feed).findByRole('heading', { name: first })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(`/api/${resource}?sort=latest&pageSize=${size}`, expect.anything());
    if (resource === 'news') {
      expect(within(feed).queryByRole('link', { name: 'View all' })).not.toBeInTheDocument();
    }
    else {
      expect(within(feed).getByRole('link', { name: 'View all' })).toHaveAttribute('href', `/${resource}`);
    }
  });

  it('asks for five news on desktop and phone alike, and five builds and guides on a phone', () => {
    renderPage({ isDesktop: false });

    expect(fetch.mock.calls.map(([url]) => url).sort()).toEqual([
      '/api/builds?sort=latest&pageSize=5',
      '/api/clips/featured',
      '/api/guides?sort=latest&pageSize=5',
      '/api/news?sort=latest&pageSize=5',
    ]);
  });

  it('plays last week\'s winning clip, muted, under its submitter\'s name', async () => {
    renderPage();

    const section = screen.getByRole('region', { name: 'Featured clip' });
    const player = await within(section).findByTitle('Locked In');
    const url = new URL(player.src);
    expect(within(section).getByRole('link', { name: 'Ravah' })).toHaveAttribute('href', '/users/4');
    expect(within(section).getByText(/"Locked In" - Submitted by/)).toHaveTextContent('"Locked In" - Submitted by Ravah');
    expect(url.searchParams.get('clip')).toBe(clip.videoId);
    expect(url.searchParams.get('muted')).toBe('true');
  });

  it('shows TowerHub\'s latest news in place of the player until a clip has won', async () => {
    renderPage({ featured: null });

    const section = await screen.findByRole('region', { name: 'Latest from TowerHub' });
    const card = (await within(section).findByRole('heading', { name: 'Welcome to TowerHub' })).closest('a');
    expect(card).toHaveAttribute('href', '/news/welcome-to-towerhub');
    expect(screen.queryByRole('region', { name: 'Featured clip' })).not.toBeInTheDocument();
    expect(document.querySelector('iframe')).toBeNull();
    expect(fetch).toHaveBeenCalledWith('/api/news?category=News&pageSize=1', expect.anything());
  });

  it('shows neither the player nor a news card until a clip has won and TowerHub has posted', async () => {
    renderPage({ featured: null, towerHubNews: [] });

    await vi.waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Featured clip' })).not.toBeInTheDocument();
      expect(screen.queryByRole('region', { name: 'Latest from TowerHub' })).not.toBeInTheDocument();
    });
    expect(fetch).toHaveBeenCalledWith('/api/news?category=News&pageSize=1', expect.anything());
  });

  it('links to install the Discord bot with its slash commands scope', () => {
    renderPage();

    const href = new URL(screen.getByRole('link', { name: 'Add our bot to your server!' }).href);
    expect(href.origin + href.pathname).toBe('https://discord.com/oauth2/authorize');
    expect(href.searchParams.get('scope')).toBe('bot applications.commands');
    expect(href.searchParams.get('permissions')).toBe('274877926400');
  });

  it('offers no sort for the news column', () => {
    renderPage();

    const news = screen.getByRole('region', { name: 'Latest News' });
    expect(within(news).queryByRole('group', { name: 'Sort' })).not.toBeInTheDocument();
  });
});
