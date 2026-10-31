import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { BuildsPage } from './BuildsPage';

const slugs = ['shadowsmoke-crown', 'stalking-amulet', 'talonflight-crossbow', 'ringblade', 'last-wish', 'health-potion'];

// Twelve builds, newest first.
const allBuilds = Array.from({ length: 12 }, (_, index) => ({
  id: index + 1,
  slug: `build-${index + 1}`,
  name: `Build ${index + 1}`,
  author: 'Ravah',
  tags: ['Mobile', 'Nuker'],
  publishedAt: '2026-10-15T09:00:00Z',
  items: slugs.map((slug) => ({ slug, name: slug })),
  setBonuses: [{ eternalSlug: 'ravah', eternalName: 'Ravah', name: 'Predator Instinct', description: 'More damage.' }],
}));

const game = {
  eternals: [{ slug: 'ravah', name: 'Ravah' }],
  items: [{ slug: 'ringblade', name: 'Ringblade' }],
};

// Answers each request for builds with its page of `builds`, or with `response` when given, and
// /api/users/me with `me`, which is signed out unless given.
function renderPage({ builds = allBuilds, response, me, path = '/builds' } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => {
    if (url === '/api/users/me') {
      return Promise.resolve(me ? Response.json(me) : new Response(null, { status: 401 }));
    }

    if (url === '/api/system/gamedata') {
      return Promise.resolve(Response.json(game));
    }

    if (url.startsWith('/api/builds/authors')) {
      return Promise.resolve(Response.json(['Vaton']));
    }

    const query = new URL(url, 'https://towerhub.io').searchParams;
    const page = Number(query.get('page'));
    const pageSize = Number(query.get('pageSize'));
    const items = builds.slice((page - 1) * pageSize, page * pageSize);
    return response ?? Promise.resolve(Response.json({ items, total: builds.length }));
  }));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={[path]}>
              <BuildsPage />
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function names() {
  return screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
}

describe('BuildsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('offers New build to a signed-in user, linking to the editor', async () => {
    renderPage({ me: { id: 1, username: 'Ravah', avatarUrl: null, role: 'User', isBanned: false } });

    expect(await screen.findByRole('link', { name: 'New build' })).toHaveAttribute('href', '/builds/new');
  });

  it('hides New build from a visitor who is not signed in', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Build 1' });
    expect(screen.queryByRole('link', { name: 'New build' })).not.toBeInTheDocument();
  });

  it('lists the newest 9 builds, and the next 9 on Load more', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Build 1' });
    expect(names()).toHaveLength(9);
    expect(screen.getByText('12 results')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/builds?sort=latest&page=1&pageSize=9', expect.anything());

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    await screen.findByRole('heading', { name: 'Build 12' });
    expect(names()).toHaveLength(12);
    expect(fetch).toHaveBeenCalledWith('/api/builds?sort=latest&page=2&pageSize=9', expect.anything());
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('shows each build\'s author, items and tags, linking to the build', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Build 2' })).closest('a');
    expect(card).toHaveAttribute('href', '/builds/build-2');
    expect(card).toHaveTextContent('Ravah');
    expect(card).not.toHaveTextContent('Created by');
    expect(card).not.toHaveTextContent('Patch');
    expect(within(card).getByRole('img', { name: 'Predator Instinct' })).toBeInTheDocument();
    expect(within(card).getAllByRole('presentation')).toHaveLength(6);
    expect(within(card).getByText('Mobile')).toBeInTheDocument();
    expect(within(card).getByText('Nuker')).toBeInTheDocument();
  });

  it('asks the API for the builds that match the search, tags and eternal', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Build 1' });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search builds' }), { target: { value: ' Hunter ' } });
    fireEvent.click(screen.getByRole('button', { name: 'More filters' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Tags/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Mobile' }));
    fireEvent.click(screen.getByRole('option', { name: 'Nuker' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Eternal/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Ravah' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/builds?search=Hunter&eternal=ravah&sort=latest&page=1&pageSize=9&tags=Mobile&tags=Nuker',
      expect.anything(),
    ));
  });

  it('asks the API for the builds that use the item chosen', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Build 1' });

    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Item/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Ringblade' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/builds?item=ringblade&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
  });

  it('asks the API for the builds of the author chosen from those the search finds', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Build 1' });

    const author = screen.getByRole('combobox', { name: /Author/ });
    fireEvent.focus(author);
    fireEvent.change(author, { target: { value: 'Vat' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Vaton' }));

    expect(fetch).toHaveBeenCalledWith('/api/builds/authors?search=Vat', expect.anything());
    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/builds?author=Vaton&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
  });

  it('asks the API for the builds of the author in the address, until cleared', async () => {
    renderPage({ path: '/builds?author=Ravah' });

    await screen.findByRole('heading', { name: 'Build 1' });
    expect(fetch).toHaveBeenCalledWith('/api/builds?author=Ravah&sort=latest&page=1&pageSize=9', expect.anything());
    expect(screen.getByRole('combobox', { name: /Author/ })).toHaveValue('Ravah');

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/builds?sort=latest&page=1&pageSize=9', expect.anything()));
    expect(screen.getByRole('combobox', { name: /Author/ })).toHaveValue('');
  });

  it('starts with the search, tags and eternal in the address', async () => {
    renderPage({ path: '/builds?search=Hunter&tags=Mobile&tags=Nuker&eternal=ravah' });

    await screen.findByRole('heading', { name: 'Build 1' });
    expect(fetch).toHaveBeenCalledWith(
      '/api/builds?search=Hunter&eternal=ravah&sort=latest&page=1&pageSize=9&tags=Mobile&tags=Nuker',
      expect.anything(),
    );
    expect(screen.getByRole('searchbox', { name: 'Search builds' })).toHaveValue('Hunter');
  });

  it('asks the API for the builds in the sort chosen, from the first page', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Build 1' });

    fireEvent.click(screen.getByRole('button', { name: 'Top' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/builds?sort=top&page=1&pageSize=9', expect.anything()));
    expect(screen.getByRole('button', { name: 'Top' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows skeleton cards while the builds load', () => {
    renderPage({ response: new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading builds' })).toBeInTheDocument();
  });

  it('says so in a toast when the builds can\'t be loaded', async () => {
    renderPage({ response: Promise.resolve(new Response(null, { status: 500 })) });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('says when there are no builds yet', async () => {
    renderPage({ builds: [] });

    expect(await screen.findByText('Nothing here yet.')).toBeInTheDocument();
  });
});
