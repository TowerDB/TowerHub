import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/CurrentUserProvider';
import { ThemeProvider } from '../../components/ThemeProvider';
import { ToastProvider } from '../../components/ToastProvider';
import { formatDate } from '../../utilities/date';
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

// Answers /api/users/me with `me`, which is signed out unless given, and the guides with `guides`.
function renderPage({ guides = Promise.resolve(Response.json(allGuides)), me } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => (
    url === '/api/users/me'
      ? Promise.resolve(me ? Response.json(me) : new Response(null, { status: 401 }))
      : guides
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter initialEntries={['/guides']}>
            <Routes>
              <Route path="guides" element={<GuidesPage />} />
            </Routes>
          </MemoryRouter>
        </CurrentUserProvider>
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
    expect(fetch).toHaveBeenCalledWith('/api/guides?take=9', expect.anything());
  });

  it('filters by category, offering General and each eternal the guides are about', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Newest' });

    openFilter('Category');
    expect(options()).toEqual(['All', 'General', 'Ravah', 'Vaton']);
    fireEvent.click(screen.getByRole('option', { name: 'General' }));

    await waitFor(() => expect(titles()).toEqual(['Ranked basics']));
  });

  it('filters by author, offering each author once', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Newest' });

    openFilter('Author');
    expect(options()).toEqual(['All', 'Ravah', 'Wanderer']);
    fireEvent.click(screen.getByRole('option', { name: 'Wanderer' }));

    await waitFor(() => expect(titles()).toEqual(['Oldest']));
  });

  it('shows each guide\'s eternal, date and summary', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Newest' })).closest('a');
    expect(card).toHaveTextContent(`Ravah - ${formatDate(newest.publishedAt)}`);
    expect(within(card).getByText('Getting started with Ravah.')).toBeInTheDocument();
  });

  it('labels a guide that isn\'t about one eternal General', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Ranked basics' })).closest('a');
    expect(card).toHaveTextContent('General - ');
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
    renderPage({ guides: Promise.resolve(Response.json([])) });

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
