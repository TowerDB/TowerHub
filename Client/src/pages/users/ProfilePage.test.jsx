import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate } from '../../utilities/content/date';
import { ProfilePage } from './ProfilePage';

const ravah = { id: 1, username: 'Ravah', avatarUrl: 'https://avatars.steamstatic.com/ravah_full.jpg', role: 'User' };
const newUser = { ...ravah, username: null };

const guide = {
  id: 1,
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  author: 'Ravah',
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
};

const draft = {
  ...guide,
  id: 3,
  slug: 'half-a-guide',
  title: 'Half a guide',
  publishedAt: '2026-10-02T09:00:00Z',
  updatedAt: '2026-10-03T09:00:00Z',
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

// Answers /api/users/me with `me` (null for signed out), the lists with one guide and one build,
// the user's drafts with `drafts`, and the username save with `save`.
function renderPage({ me = ravah, save = null, drafts = [] } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve(
    url === '/api/users/me'
      ? me ? Response.json(me) : new Response(null, { status: 401 })
      : url === '/api/guides/drafts'
        ? Response.json(drafts)
        : url.startsWith('/api/guides')
          ? Response.json({ items: [guide], total: 1 })
          : url.startsWith('/api/builds')
            ? Response.json({ items: [build], total: 1 })
            : save,
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter>
            <ProfilePage />
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function type(username) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Username' }), { target: { value: username } });
}

describe('ProfilePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the user\'s avatar and username at the top', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Ravah' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ravah' })).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.queryByRole('textbox', { name: 'Username' })).not.toBeInTheDocument();
  });

  it('shows the user\'s newest guides and builds, with no sorts, each linking to all of theirs', async () => {
    renderPage();

    const guides = await screen.findByRole('region', { name: 'My Guides' });
    expect(await within(guides).findByRole('heading', { name: 'Ravah 101' })).toBeInTheDocument();
    expect(within(guides).getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/guides?author=Ravah');
    const builds = screen.getByRole('region', { name: 'My Builds' });
    expect(await within(builds).findByRole('heading', { name: 'Shadow Hunter' })).toBeInTheDocument();
    expect(within(builds).getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/builds?author=Ravah');
    expect(screen.queryByRole('group', { name: 'Sort' })).not.toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/guides?author=Ravah&sort=latest&pageSize=3', expect.anything());
    expect(fetch).toHaveBeenCalledWith('/api/builds?author=Ravah&sort=latest&pageSize=3', expect.anything());
  });

  it('shows the user\'s drafts, each leading to it, and no link to a list of them', async () => {
    renderPage({ drafts: [draft] });

    const drafts = await screen.findByRole('region', { name: 'My Drafts' });
    const card = (await within(drafts).findByRole('heading', { name: 'Half a guide' })).closest('a');
    expect(card).toHaveAttribute('href', '/guides/half-a-guide');
    expect(card).toHaveTextContent(`Draft - ${formatDate(draft.updatedAt)}`);
    expect(within(drafts).queryByRole('link', { name: 'View all' })).not.toBeInTheDocument();
  });

  it('shows every draft, however many there are', async () => {
    const drafts = [3, 4, 5, 6].map((id) => ({ ...draft, id, title: `Draft ${id}` }));
    renderPage({ drafts });

    const region = await screen.findByRole('region', { name: 'My Drafts' });
    expect(await within(region).findAllByRole('heading', { level: 3 })).toHaveLength(4);
  });

  it('shows an empty drafts feed to a user with no drafts', async () => {
    renderPage();

    const drafts = await screen.findByRole('region', { name: 'My Drafts' });
    expect(await within(drafts).findByText('Nothing here yet.')).toBeInTheDocument();
  });

  it('shows no feeds to a user with no username, who can\'t have published anything', async () => {
    renderPage({ me: newUser });

    await screen.findByRole('textbox', { name: 'Username' });
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });

  it('asks a user with no username to choose one, and shows it once saved', async () => {
    renderPage({ me: newUser, save: Response.json({ ...ravah, username: 'Ravah_04' }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah_04');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'Ravah_04' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/users/me/username', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ username: 'Ravah_04' }),
    }));
  });

  it.each(['ra', 'Ravah Vaton', 'Rávah'])('won\'t save "%s", which breaks the rules', async (username) => {
    renderPage({ me: newUser });

    await screen.findByRole('textbox', { name: 'Username' });
    type(username);

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('says when someone already has the username, until it\'s changed', async () => {
    renderPage({ me: newUser, save: new Response(null, { status: 409 }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('That username is taken.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    type('Ravah2');
    expect(screen.queryByText('That username is taken.')).not.toBeInTheDocument();
  });

  it('shows a toast when the username can\'t be saved', async () => {
    renderPage({ me: newUser, save: new Response(null, { status: 500 }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
