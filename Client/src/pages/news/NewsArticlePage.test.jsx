import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate } from '../../utilities/content/date';
import { NewsArticlePage } from './NewsArticlePage';

const article = {
  id: 3,
  slug: 'crossplay-beta-is-live',
  category: 'Announcement',
  title: 'Crossplay Beta is Live!',
  summary: 'Spires is on.',
  author: 'Arkheron Official',
  publishedAt: '2026-10-15T09:00:00Z',
  imageUrl: 'https://clan.akamai.steamstatic.com/images/45783223/cover.png',
  body: '### Up First\n\nSpires is on, all weekend long.\n\n'
    + '![](https://clan.akamai.steamstatic.com/images/45783223/body.png)',
};

const admin = { id: 1, username: 'Ravah', avatarUrl: null, role: 'Admin' };

// One of TowerHub's own articles, as the API sends it to an admin.
const towerPost = {
  id: 9,
  slug: 'welcome-to-towerhub',
  category: 'News',
  title: 'Welcome to TowerHub',
  summary: 'What\'s here.',
  author: 'TowerHub Official',
  publishedAt: '2026-10-27T09:00:00Z',
  imageUrl: null,
  body: 'Builds, guides and news.',
  canEdit: true,
};

function ok(data, status = 200) {
  return () => Promise.resolve(Response.json(data, { status }));
}

// Answers the article with `response`, /api/users/me with `me` (signed out unless given), each of
// `api` by method and path, and no comments.
function renderPage(response, { me, path = '/news/crossplay-beta-is-live', api = {} } = {}) {
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => {
    const route = api[`${options.method ?? 'GET'} ${url}`];
    if (route) {
      return route();
    }
    else if (url === '/api/users/me') {
      return Promise.resolve(me ? Response.json(me) : new Response(null, { status: 401 }));
    }
    else if (url === '/api/system/gamedata') {
      return Promise.resolve(Response.json({ eternals: [], items: [] }));
    }
    else if (url.startsWith('/api/comments/')) {
      return Promise.resolve(Response.json({ items: [], total: 0, count: 0 }));
    }
    else {
      return response;
    }
  }));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="news" element={<p>All news</p>} />
                <Route path="news/:slug" element={<NewsArticlePage />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function field(name) {
  return screen.getByRole('textbox', { name: new RegExp(`^${name}`) });
}

function sentBody(method, url) {
  const [, options] = fetch.mock.calls.find(([calledUrl, calledOptions]) => (
    calledUrl === url && calledOptions?.method === method
  ));
  return JSON.parse(options.body);
}

async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

describe('NewsArticlePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the article with its date and author, and its Markdown body', async () => {
    renderPage(Promise.resolve(Response.json(article)));

    expect(await screen.findByRole('heading', { name: 'Crossplay Beta is Live!' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/news/crossplay-beta-is-live', expect.anything());
    expect(screen.getByText(formatDate(article.publishedAt))).toBeInTheDocument();
    expect(screen.getByText('Arkheron Official')).toBeInTheDocument();
    expect(screen.queryByText(/Announcement/)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Up First' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All news' })).toHaveAttribute('href', '/news');
  });

  it('shows the cover art, and the images in the body, without telling Steam where they were seen', async () => {
    renderPage(Promise.resolve(Response.json(article)));
    await screen.findByRole('heading', { name: 'Crossplay Beta is Live!' });

    const images = screen.getAllByRole('presentation');
    expect(images.map((image) => image.getAttribute('src'))).toEqual([
      'https://clan.akamai.steamstatic.com/images/45783223/cover.png',
      'https://clan.akamai.steamstatic.com/images/45783223/body.png',
    ]);
    expect(images.map((image) => image.getAttribute('referrerpolicy')))
      .toEqual(['no-referrer', 'no-referrer']);
  });

  it('shows the fallback image as the cover when the article has none', async () => {
    renderPage(Promise.resolve(Response.json({ ...article, imageUrl: null, body: 'Text.' })));
    await screen.findByRole('heading', { name: 'Crossplay Beta is Live!' });

    expect(screen.getByRole('presentation').getAttribute('src')).toContain('fallback');
  });

  it('shows the tower as the cover of TowerHub\'s own articles', async () => {
    renderPage(Promise.resolve(Response.json({
      ...article,
      author: 'TowerHub Official',
      imageUrl: null,
      body: 'Text.',
    })));
    await screen.findByRole('heading', { name: 'Crossplay Beta is Live!' });

    expect(screen.getByRole('presentation').getAttribute('src')).toContain('TowerBackground');
  });

  it('asks for the article\'s comments by its Id', async () => {
    renderPage(Promise.resolve(Response.json(article)));

    expect(await screen.findByRole('region', { name: /^Comments/ })).toBeInTheDocument();
    // The section asks for its comments after it renders, which can land after the check above.
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/comments/news/3?page=1', expect.anything()));
  });

  it('shows a skeleton while the article loads', () => {
    renderPage(new Promise(() => {}));

    expect(screen.getByRole('progressbar', { name: 'Loading article' })).toBeInTheDocument();
  });

  it('shows the not found page, without a toast, for an article that doesn\'t exist', async () => {
    renderPage(Promise.resolve(new Response(null, { status: 404 })));

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('offers an admin Edit and Delete on TowerHub\'s own article', async () => {
    renderPage(Promise.resolve(Response.json(towerPost)), { me: admin, path: '/news/welcome-to-towerhub' });

    expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  it.each([
    ['an admin, on Steam\'s announcements', { ...article, canEdit: false }, admin],
    // canEdit came from a signed-in request, and they've since signed out.
    ['someone who has signed out', { ...towerPost, canEdit: true }, undefined],
  ])('offers no Edit or Delete to %s', async (label, shown, me) => {
    renderPage(Promise.resolve(Response.json(shown)), { me });

    await screen.findByRole('heading', { level: 1, name: shown.title });
    await settle();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('opens the editor in place on Edit, filled in, with no topic to choose', async () => {
    renderPage(Promise.resolve(Response.json(towerPost)), { me: admin, path: '/news/welcome-to-towerhub' });

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    expect(await screen.findByRole('heading', { name: 'Edit the post' })).toBeInTheDocument();
    expect(field('Title')).toHaveValue('Welcome to TowerHub');
    expect(field('Summary')).toHaveValue('What\'s here.');
    expect(field('Body')).toHaveValue('Builds, guides and news.');
    expect(screen.queryByRole('combobox', { name: /Topic/ })).not.toBeInTheDocument();
  });

  it('shows the article, not the editor, from ?edit to someone who can\'t edit it', async () => {
    renderPage(Promise.resolve(Response.json({ ...article, canEdit: false })), {
      me: admin,
      path: '/news/crossplay-beta-is-live?edit=true',
    });

    expect(await screen.findByRole('heading', { level: 1, name: 'Crossplay Beta is Live!' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Edit the post' })).not.toBeInTheDocument();
  });

  it('saves the changes and shows the saved article without loading it again', async () => {
    renderPage(Promise.resolve(Response.json(towerPost)), {
      me: admin,
      path: '/news/welcome-to-towerhub?edit=true',
      api: { 'PUT /api/news/9': ok({ ...towerPost, title: 'Welcome back' }) },
    });
    await screen.findByRole('heading', { name: 'Edit the post' });

    fireEvent.change(field('Title'), { target: { value: 'Welcome back' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Welcome back' })).toBeInTheDocument();
    expect(sentBody('PUT', '/api/news/9')).toEqual({
      title: 'Welcome back',
      summary: 'What\'s here.',
      body: 'Builds, guides and news.',
    });
    const loads = fetch.mock.calls.filter(([url, options]) => (
      url === '/api/news/welcome-to-towerhub' && !options?.method
    ));
    expect(loads).toHaveLength(1);
  });

  it('deletes the article after confirming, and returns to all the news', async () => {
    renderPage(Promise.resolve(Response.json(towerPost)), {
      me: admin,
      path: '/news/welcome-to-towerhub',
      api: { 'DELETE /api/news/9': () => Promise.resolve(new Response(null, { status: 204 })) },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Delete article');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('All news', { selector: 'p' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/news/9', expect.objectContaining({ method: 'DELETE' }));
  });
});
