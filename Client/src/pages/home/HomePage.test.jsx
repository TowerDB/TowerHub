import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/ThemeProvider';
import { ToastProvider } from '../../components/ToastProvider';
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

function renderPage() {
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

  it.each([
    ['News', 'Patch 0.23', '/api/news?sort=latest&pageSize=5'],
    ['Guides', 'Ravah 101', '/api/guides?sort=latest&pageSize=5'],
    ['Builds', 'Shadow Hunter', '/api/builds?sort=latest&pageSize=5'],
  ])('shows the newest five in the %s feed', async (title, first, url) => {
    renderPage();

    const feed = screen.getByRole('region', { name: title });
    expect(await within(feed).findByRole('heading', { name: first })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(url, expect.anything());
    expect(within(feed).getByRole('link', { name: 'View all' }))
      .toHaveAttribute('href', `/${title.toLowerCase()}`);
  });

  it('offers no top sort for the news, which has no ratings', () => {
    renderPage();

    const sorts = within(screen.getByRole('region', { name: 'News' })).getByRole('group', { name: 'Sort' });
    expect(within(sorts).getAllByRole('button').map((button) => button.textContent)).toEqual(['Latest', 'Trending']);
  });
});
