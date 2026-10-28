import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

// Answers the article with `response`, no one signed in, and no comments.
function renderPage(response) {
  vi.stubGlobal('fetch', vi.fn((url) => (
    url === '/api/users/me'
      ? Promise.resolve(new Response(null, { status: 401 }))
      : url.startsWith('/api/comments/')
        ? Promise.resolve(Response.json({ items: [], total: 0, count: 0 }))
        : response
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter initialEntries={['/news/crossplay-beta-is-live']}>
            <Routes>
              <Route path="news/:slug" element={<NewsArticlePage />} />
            </Routes>
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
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
});
