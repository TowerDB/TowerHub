import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { NewNewsArticlePage } from './NewNewsArticlePage';

const admin = { id: 1, username: 'Ravah', avatarUrl: null, role: 'Admin' };

const welcome = {
  id: 3,
  slug: 'welcome-to-towerhub',
  category: 'News',
  title: 'Welcome to TowerHub',
  summary: 'What\'s here.',
  author: 'TowerHub Official',
  publishedAt: '2026-10-27T09:00:00Z',
  imageUrl: null,
  body: 'Builds, guides and news.',
};

function ok(data, status = 200) {
  return () => Promise.resolve(Response.json(data, { status }));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

function never() {
  return () => new Promise(() => {});
}

// Answers each request from `api`, keyed by method and path, and anything else with a 404.
function renderAt(path, api = {}) {
  const routes = {
    'GET /api/users/me': ok(admin),
    'GET /api/system/gamedata': ok({ eternals: [], items: [] }),
    'GET /api/mechanics': ok([]),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => (
    routes[`${options.method ?? 'GET'} ${url}`] ?? status(404)
  )(options)));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="news" element={<p>All news</p>} />
                <Route path="news/new" element={<NewNewsArticlePage />} />
                <Route path="news/:slug" element={<SavedArticle />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function SavedArticle() {
  const { slug } = useParams();
  return <p>Article {slug}</p>;
}

function field(name) {
  return screen.getByRole('textbox', { name: new RegExp(`^${name}`) });
}

function fill(name, value) {
  fireEvent.change(field(name), { target: { value } });
}

function sentBody(method, url) {
  const [, options] = fetch.mock.calls.find(([calledUrl, calledOptions]) => (
    calledUrl === url && calledOptions?.method === method
  ));
  return JSON.parse(options.body);
}

describe('NewNewsArticlePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['a visitor who isn\'t signed in', { 'GET /api/users/me': status(401) }],
    ['a reader', { 'GET /api/users/me': ok({ ...admin, role: 'User' }) }],
    ['a creator', { 'GET /api/users/me': ok({ ...admin, role: 'Creator' }) }],
  ])('shows %s the not found page', async (label, api) => {
    renderAt('/news/new', api);

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^Title/ })).not.toBeInTheDocument();
  });

  it('shows a skeleton until it knows who\'s signed in', () => {
    renderAt('/news/new', { 'GET /api/users/me': never() });

    expect(screen.getByRole('progressbar', { name: 'Loading the editor' })).toBeInTheDocument();
  });

  it('starts empty, with no topic to choose', async () => {
    renderAt('/news/new');

    expect(await screen.findByRole('heading', { name: 'Post news' })).toBeInTheDocument();
    expect(field('Title')).toHaveValue('');
    expect(field('Summary')).toHaveValue('');
    expect(field('Body')).toHaveValue('');
    expect(screen.queryByRole('combobox', { name: /Topic/ })).not.toBeInTheDocument();
  });

  it('lets an admin with no username post, as it\'s published as TowerHub Official', async () => {
    renderAt('/news/new', { 'GET /api/users/me': ok({ ...admin, username: null }) });

    expect(await screen.findByRole('heading', { name: 'Post news' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Published as TowerHub Official/)).toBeInTheDocument();
  });

  it('publishes what was written, trimmed, and lands on the new article', async () => {
    renderAt('/news/new', { 'POST /api/news': ok(welcome, 201) });
    await screen.findByRole('heading', { name: 'Post news' });

    fill('Title', '  Welcome to TowerHub ');
    fill('Summary', ' What\'s here. ');
    fill('Body', '\nBuilds, guides and news.\n\n');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Article welcome-to-towerhub')).toBeInTheDocument();
    expect(sentBody('POST', '/api/news')).toEqual({
      title: 'Welcome to TowerHub',
      summary: 'What\'s here.',
      body: 'Builds, guides and news.',
    });
  });

  it('keeps what was written and says why when the API refuses it', async () => {
    renderAt('/news/new', { 'POST /api/news': ok({ detail: 'A title needs a letter or a number.' }, 400) });
    await screen.findByRole('heading', { name: 'Post news' });
    fill('Title', 'Welcome to TowerHub');
    fill('Summary', 'What\'s here.');
    fill('Body', 'Builds, guides and news.');

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A title needs a letter or a number.');
    expect(field('Title')).toHaveValue('Welcome to TowerHub');
    expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
  });

  it('cancels back to all the news', async () => {
    renderAt('/news/new');

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('All news')).toBeInTheDocument();
  });
});
