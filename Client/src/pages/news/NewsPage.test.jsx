import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate } from '../../utilities/content/date';
import { NewsPage } from './NewsPage';

// Twelve articles, newest first.
const allArticles = Array.from({ length: 12 }, (_, index) => ({
  slug: `article-${index + 1}`,
  category: 'PatchNotes',
  title: `Article ${index + 1}`,
  summary: `What changed in article ${index + 1}.`,
  author: 'Arkheron Official',
  publishedAt: '2026-10-15T09:00:00Z',
  imageUrl: index === 0 ? 'https://clan.akamai.steamstatic.com/images/1/cover.png' : null,
}));

function user(role) {
  return { id: 1, username: 'Ravah', avatarUrl: null, role };
}

// Answers /api/users/me with `me`, which is signed out unless given, and each request for the news
// with its page of `articles`, or with `response` when given.
function renderPage({ articles = allArticles, response, me, path = '/news' } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => {
    if (url === '/api/users/me') {
      return Promise.resolve(me ? Response.json(me) : new Response(null, { status: 401 }));
    }

    const query = new URL(url, 'https://towerhub.io').searchParams;
    const page = Number(query.get('page'));
    const pageSize = Number(query.get('pageSize'));
    const items = articles.slice((page - 1) * pageSize, page * pageSize);
    return response ?? Promise.resolve(Response.json({ items, total: articles.length }));
  }));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter initialEntries={[path]}>
            <Routes>
              <Route path="news" element={<NewsPage />} />
            </Routes>
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

function titles() {
  return screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
}

describe('NewsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the newest 9 articles, and the next 9 on Load more', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Article 1' });
    expect(titles()).toHaveLength(9);
    expect(screen.getByText('12 results')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/news?sort=latest&page=1&pageSize=9', expect.anything());

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    await screen.findByRole('heading', { name: 'Article 12' });
    expect(titles()).toHaveLength(12);
    expect(fetch).toHaveBeenCalledWith('/api/news?sort=latest&page=2&pageSize=9', expect.anything());
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('shows each article\'s category, date and summary, linking to the article', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Article 1' })).closest('a');
    expect(card).toHaveAttribute('href', '/news/article-1');
    expect(card).toHaveTextContent(`Patch notes - ${formatDate('2026-10-15T09:00:00Z')}`);
    expect(within(card).getByText('What changed in article 1.')).toBeInTheDocument();
  });

  it('shows the cover art of an article on its card', async () => {
    renderPage();

    const card = (await screen.findByRole('heading', { name: 'Article 1' })).closest('a');
    expect(within(card).getByRole('presentation'))
      .toHaveAttribute('src', 'https://clan.akamai.steamstatic.com/images/1/cover.png');
  });

  it('asks the API for the articles that match the search and category', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Article 1' });

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search news' }), { target: { value: ' Hotfix ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Category/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent))
      .toEqual(['All', 'Announcement', 'News', 'Patch notes']);
    fireEvent.click(screen.getByRole('option', { name: 'Patch notes' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/news?search=Hotfix&category=PatchNotes&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
  });

  it('uses the news category from the address when opening a category link', async () => {
    renderPage({ path: '/news?category=PatchNotes' });

    await screen.findByRole('heading', { name: 'Article 1' });
    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/news?category=PatchNotes&sort=latest&page=1&pageSize=9',
      expect.anything(),
    ));
    expect(screen.getByRole('combobox', { name: /Category/ })).toHaveTextContent('Patch notes');
  });

  it('sorts by the address\'s sort, offering latest and trending but not top', async () => {
    renderPage({ path: '/news?sort=trending' });

    await screen.findByRole('heading', { name: 'Article 1' });
    expect(fetch).toHaveBeenCalledWith('/api/news?sort=trending&page=1&pageSize=9', expect.anything());
    const sorts = screen.getByRole('group', { name: 'Sort' });
    expect(within(sorts).getAllByRole('button').map((button) => button.textContent)).toEqual(['Latest', 'Trending']);
    expect(within(sorts).getByRole('button', { name: 'Trending' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('asks the API again from the first page when another sort is chosen', async () => {
    renderPage();
    await screen.findByRole('heading', { name: 'Article 1' });
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    await screen.findByRole('heading', { name: 'Article 12' });

    fireEvent.click(screen.getByRole('button', { name: 'Trending' }));

    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      '/api/news?sort=trending&page=1&pageSize=9',
      expect.anything(),
    ));
    expect(screen.getByRole('button', { name: 'Trending' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows skeleton cards while the news loads', () => {
    renderPage({ response: new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading news' })).toBeInTheDocument();
  });

  it('says so in a toast when the news can\'t be loaded', async () => {
    renderPage({ response: Promise.resolve(new Response(null, { status: 500 })) });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('says when there\'s no news yet', async () => {
    renderPage({ articles: [] });

    expect(await screen.findByText('Nothing here yet.')).toBeInTheDocument();
  });

  it('offers an admin a new post', async () => {
    renderPage({ me: user('Admin') });

    expect(await screen.findByRole('link', { name: 'New post' })).toHaveAttribute('href', '/news/new');
  });

  it('lets an admin with no username post, as it\'s published as TowerHub Official', async () => {
    renderPage({ me: { ...user('Admin'), username: null } });

    expect(await screen.findByRole('link', { name: 'New post' })).not.toHaveAttribute('aria-disabled');
  });

  it.each([
    ['a creator', user('Creator')],
    ['a reader', user('User')],
    ['a visitor who isn\'t signed in', undefined],
  ])('offers %s no posting', async (label, me) => {
    renderPage({ me });

    await screen.findByRole('heading', { name: 'Article 1' });
    await settle();
    expect(screen.queryByRole('link', { name: 'New post' })).not.toBeInTheDocument();
  });
});
