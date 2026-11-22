import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate } from '../../utilities/content/date';
import { ProfilePage } from './ProfilePage';

const ravah = { id: 1, username: 'Ravah', avatarUrl: 'https://cdn.discordapp.com/avatars/80351110224678912/ravah.png', role: 'User', badge: null, badges: [] };
const creatorBadge = { id: 2, name: 'Creator', description: 'This user is a TowerHub creator' };
const bonfireBadge = { id: 3, name: 'Bonfire Studios', description: 'This user is a Bonfire Studios developer' };
const withBoth = { ...ravah, badge: creatorBadge, badges: [creatorBadge, bonfireBadge] };
const withCreator = { ...ravah, badge: creatorBadge, badges: [creatorBadge] };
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
// the user's drafts with `drafts`, and a save of the username or the badge with `save`.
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

  it('shows every draft', async () => {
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
    renderPage({ me: newUser, save: new Response(null, { status: 400 }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('offers no badge choice to a user who has earned none', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Ravah' });
    expect(screen.queryByRole('combobox', { name: 'My Badges' })).not.toBeInTheDocument();
  });

  it('shows the badge beside the user\'s name as chosen among those they\'ve earned', async () => {
    renderPage({ me: withBoth });

    expect(await screen.findByRole('combobox', { name: 'My Badges' })).toBeInTheDocument();
    const input = screen.getByRole('combobox', { name: 'My Badges' });
    expect(input).toHaveValue('Creator');
    fireEvent.mouseDown(input);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'CreatorThis user is a TowerHub creator',
      'Bonfire StudiosThis user is a Bonfire Studios developer',
    ]);
  });

  it('shows the badge the user chooses, and saves it', async () => {
    renderPage({
      me: withBoth,
      save: Response.json({ ...withBoth, badge: bonfireBadge }),
    });

    fireEvent.mouseDown(await screen.findByRole('combobox', { name: 'My Badges' }));
    fireEvent.click(screen.getByRole('option', { name: /Bonfire Studios/ }));

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('Bonfire Studios'));
    expect(fetch).toHaveBeenCalledWith('/api/users/me/badge', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ badgeId: 3 }),
    }));
  });

  it('shows no badge when the user clears the choice', async () => {
    renderPage({
      me: withCreator,
      save: Response.json({ ...withCreator, badge: null }),
    });

    await screen.findByRole('combobox', { name: 'My Badges' });
    fireEvent.click(screen.getByTitle('Clear'));

    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue(''));
    expect(fetch).toHaveBeenCalledWith('/api/users/me/badge', expect.objectContaining({
      body: JSON.stringify({ badgeId: null }),
    }));
  });

  it('keeps the badge as it was, with a toast, when the choice can\'t be saved', async () => {
    renderPage({
      me: withBoth,
      save: new Response(null, { status: 404 }),
    });

    fireEvent.mouseDown(await screen.findByRole('combobox', { name: 'My Badges' }));
    fireEvent.click(screen.getByRole('option', { name: /Bonfire Studios/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('combobox')).toHaveValue('Creator');
  });
});
