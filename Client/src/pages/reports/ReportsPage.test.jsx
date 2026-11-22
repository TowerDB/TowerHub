import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { ReportsPage } from './ReportsPage';

const admin = { id: 1, username: 'Kasa', avatarUrl: null, role: 'Admin', isBanned: false };

const reportedComment = {
  target: 'GuideComments',
  id: 3,
  commentTargetId: 7,
  authorId: 4,
  author: 'Ravah',
  avatarUrl: null,
  text: 'Something rude',
  reportCount: 3,
  lastReportedAt: '2026-10-28T09:00:00Z',
};

const reportedGuide = {
  target: 'Guides',
  id: 7,
  slug: 'spam-guide',
  commentTargetId: null,
  authorId: 5,
  author: 'Vaton',
  avatarUrl: null,
  text: 'Spam guide',
  reportCount: 1,
  lastReportedAt: '2026-10-27T09:00:00Z',
};

function ok(data, status = 200) {
  return () => Promise.resolve(Response.json(data, { status }));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

// Answers each request from `api` in turn, keyed by method and path, and anything else with a
// 404. A list of answers gives the next one each time, keeping the last.
function renderPage({ me = admin, api = {} } = {}) {
  const routes = {
    'GET /api/users/me': me ? ok(me) : status(401),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => {
    const key = `${options.method ?? 'GET'} ${url}`;
    const answers = [routes[key] ?? status(404)].flat();
    if (answers.length > 1) {
      routes[key] = answers.slice(1);
    }

    return answers[0]();
  }));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter initialEntries={['/reports']}>
            <Routes>
              <Route path="reports" element={<ReportsPage />} />
            </Routes>
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('ReportsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists what was reported with its author, what it says and how often it was reported', async () => {
    renderPage({ api: { 'GET /api/reports?page=1': ok({ items: [reportedComment, reportedGuide], total: 2 }) } });

    const [comment, guide] = await screen.findAllByRole('listitem');

    expect(within(comment).getByRole('link', { name: 'Ravah' })).toHaveAttribute('href', '/users/4');
    expect(within(comment).getByText('Comment on a guide')).toBeInTheDocument();
    expect(within(comment).getByText('Something rude')).toBeInTheDocument();
    expect(within(comment).getByText('3 reports')).toBeInTheDocument();
    expect(within(guide).getByRole('link', { name: 'Spam guide' })).toHaveAttribute('href', '/guides/spam-guide');
    expect(within(guide).getByText('1 report')).toBeInTheDocument();
  });

  it('says so when nothing has been reported', async () => {
    renderPage({ api: { 'GET /api/reports?page=1': ok({ items: [], total: 0 }) } });

    expect(await screen.findByText('Nothing has been reported.')).toBeInTheDocument();
  });

  it('dismisses the reports and reads the page again', async () => {
    renderPage({
      api: {
        'GET /api/reports?page=1': [
          ok({ items: [reportedComment, reportedGuide], total: 2 }),
          ok({ items: [reportedGuide], total: 1 }),
        ],
        'DELETE /api/reports/guidecomments/3': status(204),
      },
    });

    const [comment] = await screen.findAllByRole('listitem');
    fireEvent.click(within(comment).getByRole('button', { name: 'Dismiss' }));

    await vi.waitFor(() => expect(screen.queryByText('Something rude')).not.toBeInTheDocument());
    expect(screen.getByText('Spam guide')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/reports/guidecomments/3', expect.objectContaining({ method: 'DELETE' }));
  });

  it('deletes a reported comment through the comments API after confirming', async () => {
    renderPage({
      api: {
        'GET /api/reports?page=1': [
          ok({ items: [reportedComment], total: 1 }),
          ok({ items: [], total: 0 }),
        ],
        'DELETE /api/comments/guides/7/3': ok({ removed: 1 }),
      },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete comment' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Nothing has been reported.')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/comments/guides/7/3', expect.objectContaining({ method: 'DELETE' }));
  });

  it('plays a reported clip in the feed, and deletes it through the clips API after confirming', async () => {
    const reportedClip = {
      target: 'Clips',
      id: 11,
      slug: null,
      commentTargetId: null,
      authorId: 4,
      author: 'Ravah',
      avatarUrl: null,
      text: 'Locked In',
      reportCount: 2,
      lastReportedAt: '2026-11-18T09:00:00Z',
      platform: 'YouTube',
      videoId: 'dQw4w9WgXcQ',
    };
    renderPage({
      api: {
        'GET /api/reports?page=1': [
          ok({ items: [reportedClip], total: 1 }),
          ok({ items: [], total: 0 }),
        ],
        'DELETE /api/clips/11': status(204),
      },
    });

    const [clip] = await screen.findAllByRole('listitem');
    expect(within(clip).getByTitle('Locked In')).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    fireEvent.click(within(clip).getByRole('button', { name: 'Delete clip' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Delete "Locked In"? Its votes go with it. This can\'t be undone.')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Nothing has been reported.')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/clips/11', expect.objectContaining({ method: 'DELETE' }));
  });

  it('shows anyone but an admin the not-found page, and asks the API for nothing', async () => {
    renderPage({ me: { ...admin, role: 'User' } });

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/reports?page=1', expect.anything());
  });
});
