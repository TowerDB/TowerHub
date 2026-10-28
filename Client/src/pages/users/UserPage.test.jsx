import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { UserPage } from './UserPage';

const ravah = { id: 4, username: 'Ravah', avatarUrl: 'https://avatars.steamstatic.com/ravah_full.jpg' };

const guide = {
  id: 1,
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  author: 'Ravah',
  eternal: null,
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
};

const build = {
  id: 2,
  name: 'Shadow Hunter',
  author: 'Ravah',
  tags: [],
  publishedAt: '2026-10-15T09:00:00Z',
  items: [],
  setBonuses: [],
};

// Answers /api/users/4 with `user`, and the lists with one guide and one build.
function renderPage({ user = Promise.resolve(Response.json(ravah)) } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => (
    url.startsWith('/api/users/')
      ? user
      : Promise.resolve(Response.json(
          url.startsWith('/api/guides') ? { items: [guide], total: 1 } : { items: [build], total: 1 },
        ))
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={['/users/4']}>
          <Routes>
            <Route path="users/:id" element={<UserPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('UserPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the user\'s avatar and username at the top', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ravah' })).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(fetch).toHaveBeenCalledWith('/api/users/4', expect.anything());
  });

  it('shows the user\'s newest guides and builds, with no sorts, each linking to all of theirs', async () => {
    renderPage();

    const guides = await screen.findByRole('region', { name: 'Guides by Ravah' });
    expect(await within(guides).findByRole('heading', { name: 'Ravah 101' })).toBeInTheDocument();
    expect(within(guides).getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/guides?author=Ravah');
    const builds = screen.getByRole('region', { name: 'Builds by Ravah' });
    expect(await within(builds).findByRole('heading', { name: 'Shadow Hunter' })).toBeInTheDocument();
    expect(within(builds).getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/builds?author=Ravah');
    expect(screen.queryByRole('group', { name: 'Sort' })).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/guides?author=Ravah&sort=latest&pageSize=3', expect.anything());
    expect(fetch).toHaveBeenCalledWith('/api/builds?author=Ravah&sort=latest&pageSize=3', expect.anything());
  });

  it('shows a skeleton while the user loads', () => {
    renderPage({ user: new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading user' })).toBeInTheDocument();
  });

  it('shows the not found page, and no toast, for a user who doesn\'t exist or has no username', async () => {
    renderPage({ user: Promise.resolve(new Response(null, { status: 404 })) });

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
