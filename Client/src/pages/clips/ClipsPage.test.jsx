import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDateTime } from '../../utilities/content/date';
import { ClipsPage } from './ClipsPage';

const vaton = { id: 2, username: 'Vaton', avatarUrl: null, role: 'User', isBanned: false };
const admin = { id: 3, username: 'Kasa', avatarUrl: null, role: 'Admin', isBanned: false };

const lockedIn = {
  id: 11,
  title: 'Locked In',
  platform: 'Twitch',
  videoId: 'PolishedComfortableCaribouPanicBasket-LucY_E_1zpr_Mqcj',
  submitterId: 4,
  submitter: 'Ravah',
  submitterRole: 'User',
};

const tripleKill = {
  id: 12,
  title: 'Triple Kill',
  platform: 'YouTube',
  videoId: 'dQw4w9WgXcQ',
  submitterId: 5,
  submitter: 'Edani',
  submitterRole: 'Creator',
};

const standings = [{ ...tripleKill, id: 21, likes: 4 }, { ...lockedIn, id: 22, likes: 1 }];

const currentRound = {
  endsAt: '2026-11-23T00:00:00Z',
  clipCount: 2,
  queue: [lockedIn, tripleKill],
};

function ok(data) {
  return () => Promise.resolve(Response.json(data));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

// Answers each request from `api` in turn, keyed by method and path, and anything else with a
// 404. A list of answers gives the next one each time, keeping the last.
function renderPage({ me = vaton, api = {} } = {}) {
  const routes = {
    'GET /api/users/me': me ? ok(me) : status(401),
    'GET /api/clips/queue': ok(currentRound),
    'GET /api/clips/previous/standings': ok(standings),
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
          <MemoryRouter initialEntries={['/clips']}>
            <Routes>
              <Route path="clips" element={<ClipsPage />} />
            </Routes>
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function getVote() {
  return screen.getByRole('region', { name: 'Vote' });
}

// The page behind a dialog is hidden from role queries until the dialog has faded out.
async function waitForDialogToClose() {
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

describe('ClipsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('heads the page with this week\'s vote and when it closes', async () => {
    renderPage();

    const closes = await screen.findByText(formatDateTime(currentRound.endsAt));
    expect(closes).toHaveAttribute('datetime', currentRound.endsAt);
    expect(closes.parentElement).toHaveTextContent(`Voting closes ${formatDateTime(currentRound.endsAt)}`);
    expect(screen.getAllByRole('heading', { name: 'This week\'s vote' })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('This week\'s vote');
  });

  it('ranks last week\'s round under the vote, each clip linked to its own site', async () => {
    renderPage();

    await screen.findAllByRole('listitem');
    const standings = screen.getByRole('region', { name: 'Last week\'s top 10' });
    const [first, second] = within(standings).getAllByRole('listitem');
    expect(within(first).getByRole('link', { name: 'Triple Kill' }))
      .toHaveAttribute('href', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(within(first).getByText('4 likes')).toBeInTheDocument();
    expect(within(second).getByText('1 like')).toBeInTheDocument();
  });

  it('plays the first clip in the queue, under its submitter\'s name', async () => {
    renderPage();

    const player = await screen.findByTitle('Locked In');
    const vote = getVote();
    expect(new URL(player.src).searchParams.get('clip')).toBe(lockedIn.videoId);
    expect(within(vote).getByRole('heading', { name: 'Locked In' })).toBeInTheDocument();
    expect(within(vote).getByRole('link', { name: 'Ravah' })).toHaveAttribute('href', '/users/4');
    expect(within(vote).queryByText(/^\d+ likes?$/)).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Standings' })).not.toBeInTheDocument();
  });

  it.each([
    ['Like', true],
    ['Dislike', false],
  ])('records a %s and moves on to the next clip', async (button, isLiked) => {
    renderPage({ api: { 'POST /api/clips/11/rating': status(204) } });

    fireEvent.click(await screen.findByRole('button', { name: button }));

    expect(await within(getVote()).findByRole('heading', { name: 'Triple Kill' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/clips/11/rating', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ isLiked }),
    }));
  });

  it('moves on from a clip the user had already rated, without an error', async () => {
    renderPage({ api: { 'POST /api/clips/11/rating': status(409) } });

    fireEvent.click(await screen.findByRole('button', { name: 'Like' }));

    expect(await within(getVote()).findByRole('heading', { name: 'Triple Kill' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says when nothing is left to rate', async () => {
    renderPage({ api: { 'GET /api/clips/queue': ok({ ...currentRound, queue: [] }) } });

    expect(await screen.findByText(
      `You're all caught up. The next round opens ${formatDateTime(currentRound.endsAt)}.`,
    )).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Like' })).not.toBeInTheDocument();
  });

  it('asks someone signed out to sign in to vote, and offers them no submit button', async () => {
    renderPage({ me: null });

    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      `/api/auth/discord/login?returnUrl=${encodeURIComponent('/')}`,
    );
    const vote = getVote();
    expect(within(vote).queryByRole('button', { name: 'Like' })).not.toBeInTheDocument();
    expect(within(vote).queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Submit a clip' })).not.toBeInTheDocument();
  });

  it('disables voting for a banned user, and offers them no submit button', async () => {
    renderPage({ me: { ...vaton, isBanned: true } });

    const vote = getVote();
    expect(await within(vote).findByRole('button', { name: 'Like' })).toBeDisabled();
    expect(within(vote).getByRole('button', { name: 'Dislike' })).toBeDisabled();
    expect(screen.queryByRole('link', { name: 'Submit a clip' })).not.toBeInTheDocument();
  });

  it('takes a reported clip out of the queue', async () => {
    renderPage({ api: { 'POST /api/reports/clips/11': status(204) } });

    fireEvent.click(await screen.findByRole('button', { name: 'Report' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Report' }));
    await waitForDialogToClose();

    expect(within(getVote()).getByRole('heading', { name: 'Triple Kill' })).toBeInTheDocument();
  });

  it('lets an admin delete a clip in place of reporting it', async () => {
    renderPage({ me: admin, api: { 'DELETE /api/clips/11': status(204) } });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));
    await waitForDialogToClose();

    expect(within(getVote()).getByRole('heading', { name: 'Triple Kill' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/clips/11', expect.objectContaining({ method: 'DELETE' }));
  });

  it('links to the page that submits a clip', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'Submit a clip' })).toHaveAttribute('href', '/clips/new');
  });

  it('needs a username to submit a clip', async () => {
    renderPage({ me: { ...vaton, username: null } });

    expect(await screen.findByRole('link', { name: 'Submit a clip' })).toHaveAttribute('aria-disabled', 'true');
  });
});
