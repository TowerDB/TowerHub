import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { UserPage } from './UserPage';

const ravah = { id: 4, username: 'Ravah', avatarUrl: 'https://cdn.discordapp.com/avatars/80351110224678912/ravah.png' };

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
  id: 2,
  name: 'Shadow Hunter',
  author: 'Ravah',
  tags: [],
  publishedAt: '2026-10-15T09:00:00Z',
  items: [],
  setBonuses: [],
};

// Answers /api/users/4 with `user`, a ban with 204, and the lists with one guide and one build.
function renderPage({ user = Promise.resolve(Response.json(ravah)) } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => (
    url.endsWith('/ban')
      ? Promise.resolve(new Response(null, { status: 204 }))
      : url.startsWith('/api/users/')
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

  it('shows Ban user only when the signed-in user can ban this user', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ban user' })).not.toBeInTheDocument();
  });

  it('bans the user once an admin confirms, deleting only what they checked', async () => {
    renderPage({ user: Promise.resolve(Response.json({ ...ravah, canBan: true })) });

    fireEvent.click(await screen.findByRole('button', { name: 'Ban user' }));
    const dialog = await screen.findByRole('dialog', { name: 'Ban Ravah' });
    const commentsAndRatings = within(dialog).getByRole('checkbox', { name: 'Delete their comments and ratings' });
    const guidesAndBuilds = within(dialog).getByRole('checkbox', { name: 'Delete their guides, builds and clips' });
    expect(commentsAndRatings).not.toBeChecked();
    expect(guidesAndBuilds).not.toBeChecked();
    fireEvent.click(guidesAndBuilds);
    fireEvent.click(within(dialog).getByRole('button', { name: 'Ban' }));

    expect(await screen.findByText('Ravah is banned.')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/users/4/ban', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ deleteCommentsAndRatings: false, deleteGuidesAndBuilds: true }),
    }));
    expect(screen.queryByRole('button', { name: 'Ban user' })).not.toBeInTheDocument();
    expect(screen.getByText('This user is banned.')).toBeInTheDocument();
  });

  it('shows anyone that a banned user is banned, under their name', async () => {
    renderPage({ user: Promise.resolve(Response.json({ ...ravah, isBanned: true })) });

    expect(await screen.findByText('This user is banned.')).toBeInTheDocument();
  });

  it('starts the dialog unchecked each time it opens', async () => {
    renderPage({ user: Promise.resolve(Response.json({ ...ravah, canBan: true })) });

    fireEvent.click(await screen.findByRole('button', { name: 'Ban user' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Delete their comments and ratings' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Ban user' }));

    expect(await screen.findByRole('checkbox', { name: 'Delete their comments and ratings' })).not.toBeChecked();
    expect(fetch).not.toHaveBeenCalledWith('/api/users/4/ban', expect.anything());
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
