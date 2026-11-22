import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { NewClipPage } from './NewClipPage';

const vaton = { id: 2, username: 'Vaton', avatarUrl: null, role: 'User', isBanned: false };

function ok(data) {
  return () => Promise.resolve(Response.json(data));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

// Answers each request from `api`, keyed by method and path, and anything else with a 404.
function renderPage({ me = vaton, api = {} } = {}) {
  const routes = {
    'GET /api/users/me': me ? ok(me) : status(401),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => (routes[`${options.method ?? 'GET'} ${url}`] ?? status(404))()));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter initialEntries={['/clips/new']}>
            <Routes>
              <Route path="clips" element={<p>All clips</p>} />
              <Route path="clips/new" element={<NewClipPage />} />
            </Routes>
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function fillIn(title, link) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), { target: { value: title } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Link' }), { target: { value: link } });
}

describe('NewClipPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the rules beside the form', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Submit a clip' })).toBeInTheDocument();
    const rules = screen.getByRole('region', { name: 'Rules' });
    expect(within(rules).getByText(/One clip per user, per week/)).toBeInTheDocument();
    expect(within(rules).getByText(/can only be submitted once/)).toBeInTheDocument();
  });

  it('submits the clip with its title trimmed, and goes back to the vote', async () => {
    renderPage({ api: { 'PUT /api/clips/submission': status(204) } });

    await screen.findByRole('textbox', { name: 'Title' });
    fillIn('  Locked In ', 'https://clips.twitch.tv/abc');
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('All clips')).toBeInTheDocument();
    expect(screen.getByText('Clip submitted')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/clips/submission', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ title: 'Locked In', link: 'https://clips.twitch.tv/abc' }),
    }));
  });

  it('stays on the form when the API refuses the clip', async () => {
    renderPage({
      api: {
        'PUT /api/clips/submission': () => Promise.resolve(Response.json(
          { detail: 'This clip has already been submitted.' },
          { status: 409 },
        )),
      },
    });

    await screen.findByRole('textbox', { name: 'Title' });
    fillIn('Locked In', 'https://clips.twitch.tv/abc');
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('This clip has already been submitted.')).toBeInTheDocument();
    expect(screen.queryByText('All clips')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  it('asks the user to accept the rules first, and submits nothing if they cancel', async () => {
    renderPage({ api: { 'PUT /api/clips/submission': status(204) } });

    await screen.findByRole('textbox', { name: 'Title' });
    fillIn('Locked In', 'https://clips.twitch.tv/abc');
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm submission' });
    expect(within(dialog).getByText(/By clicking "Submit", you confirm that you have read/))
      .toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(fetch).not.toHaveBeenCalledWith('/api/clips/submission', expect.objectContaining({ method: 'PUT' }));
  });

  it('flags a link that isn\'t a YouTube, Twitch or Medal clip, and won\'t submit it', async () => {
    renderPage();

    await screen.findByRole('textbox', { name: 'Title' });
    fillIn('Locked In', 'https://example.com/watch?v=dQw4w9WgXcQ');

    expect(screen.getByText('Invalid link')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
    fireEvent.submit(screen.getByRole('textbox', { name: 'Link' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/clips/submission', expect.objectContaining({ method: 'PUT' }));
  });

  it('waits for a title of at least three characters and a link', async () => {
    renderPage();

    await screen.findByRole('textbox', { name: 'Title' });
    fillIn('ab ', 'https://youtu.be/dQw4w9WgXcQ');

    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
    expect(screen.getByText('A title is 3 to 50 characters.')).toBeInTheDocument();
  });

  it('says in the confirmation that a clip already submitted this week is replaced', async () => {
    renderPage({ api: { 'PUT /api/clips/submission': status(204) } });

    await screen.findByRole('textbox', { name: 'Title' });
    fillIn('Triple Kill', 'https://youtu.be/dQw4w9WgXcQ');
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm submission' });
    expect(within(dialog).getByText(/this replaces it\./)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/clips/submission', expect.anything());
  });

  it.each([
    ['someone signed out', null],
    ['a user without a username', { ...vaton, username: null }],
    ['a banned user', { ...vaton, isBanned: true }],
  ])('shows %s the not-found page', async (_, me) => {
    renderPage({ me });

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
  });
});
