import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate } from '../../utilities/content/date';
import { GuidesPage } from './GuidesPage';

function guide(overrides) {
  return {
    id: 1,
    title: 'Ravah 101',
    summary: 'Getting started with Ravah.',
    author: 'Ravah',
    eternal: { slug: 'ravah', name: 'Ravah' },
    publishedAt: '2026-10-01T09:00:00Z',
    updatedAt: null,
    readingMinutes: 4,
    ...overrides,
  };
}

const newest = guide({ id: 3, title: 'Newest' });
const general = guide({ id: 2, title: 'Ranked basics', eternal: null });
const oldest = guide({
  id: 1,
  title: 'Oldest',
  author: 'Wanderer',
  eternal: { slug: 'vaton', name: 'Vaton' },
});

function user(role) {
  return { id: 1, username: 'Ravah', avatarUrl: null, role };
}

const allGuides = [newest, general, oldest];

const game = {
  eternals: [{ slug: 'ravah', name: 'Ravah' }, { slug: 'vaton', name: 'Vaton' }],
  items: [],
};

// Answers /api/users/me with `me`, which is signed out unless given, and the guides with `guides`.
function renderPage({
  guides = Promise.resolve(Response.json({ items: allGuides, total: 3 })),
  me,
  path = '/guides',
} = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => {
    if (url === '/api/users/me') {
      return Promise.resolve(me ? Response.json(me) : new Response(null, { status: 401 }));
    }

    if (url === '/api/system/gamedata') {
      return Promise.resolve(Response.json(game));
    }

    if (url.startsWith('/api/guides/authors')) {
      return Promise.resolve(Response.json(['Wanderer']));
    }

    return guides;
  }));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="guides" element={<GuidesPage />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

// Lets every request that's already answered finish, so something that should stay hidden has
// had its chance to show.
async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

function titles() {
  return screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
}

function openFilter(label) {
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: new RegExp(label) }));
}

function options() {
  return screen.getAllByRole('option').map((option) => option.textContent);
}

describe('GuidesPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the newest 9 guides, in the order the API gives them', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Newest' });
    expect(titles()).toEqual(['Newest', 'Ranked basics', 'Oldest']);
    expect(fetch).toHaveBeenCalledWith('/api/guides?sort=latest&page=1&pageSize=9', expect.anything());
  });

  it('asks the API for the guides in the sort chosen', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Newest' });

    fireEvent.click(screen.getByRole('button', { name: 'Top' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/guides?sort=top&page=1&pageSize=9', expect.anything()));
    expect(screen.getByRole('button', { name: 'Top' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks the API for the guides of the category chosen, offering General, Eternal Guides and each eternal', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Newest' });

    openFilter('Category');
    expect(options()).toEqual(['All', 'General', 'Eternal Guides', 'Ravah', 'Vaton']);
    fireEvent.click(screen.getByRole('option', { name: 'Vaton' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/guides?category=vaton&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
  });

  it('asks the API for all Eternal Guides when the category is in the address', async () => {
    renderPage({ path: '/guides?category=eternal' });

    await screen.findByRole('heading', { name: 'Newest' });
    expect(fetch).toHaveBeenCalledWith(
      '/api/guides?category=eternal&sort=latest&page=1&pageSize=9',
      expect.anything(),
    );
    expect(screen.getByRole('combobox', { name: /Category/ })).toHaveTextContent('Eternal Guides');
  });

  it('asks the API for the guides a search finds', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Newest' });

    fireEvent.change(screen.getByLabelText('Search guides'), { target: { value: ' combo ' } });

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/guides?search=combo&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
  });

  it('asks the API for the guides of the author chosen from those the search finds', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Newest' });

    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    const author = screen.getByRole('combobox', { name: /Author/ });
    fireEvent.focus(author);
    fireEvent.change(author, { target: { value: 'Wan' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Wanderer' }));

    expect(fetch).toHaveBeenCalledWith('/api/guides/authors?search=Wan', expect.anything());
    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/guides?author=Wanderer&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
  });

  it('asks the API for the guides of the author in the address, as a user\'s page links to', async () => {
    renderPage({ path: '/guides?author=Ravah' });

    await screen.findByRole('heading', { name: 'Newest' });
    expect(fetch).toHaveBeenCalledWith('/api/guides?author=Ravah&sort=latest&page=1&pageSize=9', expect.anything());
    expect(fetch).not.toHaveBeenCalledWith('/api/guides?sort=latest&page=1&pageSize=9', expect.anything());
    expect(screen.getByRole('combobox', { name: /Author/ })).toHaveValue('Ravah');
  });

  it('shows each guide\'s author, date and summary', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Newest' })).closest('a');
    expect(card).toHaveTextContent(`Ravah - ${formatDate(newest.publishedAt)}`);
    expect(within(card).getByText('Getting started with Ravah.')).toBeInTheDocument();
  });

  it('links each card to its guide', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Newest' })).closest('a');
    expect(card).toHaveAttribute('href', '/guides/3');
  });

  it('shows skeleton cards while the guides load', () => {
    renderPage({ guides: new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading guides' })).toBeInTheDocument();
  });

  it('says so in a toast when the guides can\'t be loaded', async () => {
    renderPage({ guides: Promise.resolve(new Response(null, { status: 500 })) });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('says when there are no guides yet', async () => {
    renderPage({ guides: Promise.resolve(Response.json({ items: [], total: 0 })) });

    expect(await screen.findByText('Nothing here yet.')).toBeInTheDocument();
  });

  it.each(['Creator', 'Admin'])('offers a %s a new guide', async (role) => {
    renderPage({ me: user(role) });

    expect(await screen.findByRole('link', { name: 'New guide' })).toHaveAttribute('href', '/guides/new');
  });

  it('disables the new guide button for a creator with no username, and says why', async () => {
    renderPage({ me: { ...user('Creator'), username: null } });

    const button = await screen.findByRole('link', { name: 'New guide' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    fireEvent.mouseOver(button.parentElement);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('You must set a username');
  });

  it.each([
    ['a reader', user('User')],
    ['a visitor who isn\'t signed in', undefined],
  ])('offers %s no writing', async (label, me) => {
    renderPage({ me });

    await screen.findByRole('heading', { name: 'Newest' });
    await settle();
    expect(screen.queryByRole('link', { name: 'New guide' })).not.toBeInTheDocument();
  });
});
