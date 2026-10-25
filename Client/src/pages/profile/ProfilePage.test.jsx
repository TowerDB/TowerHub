import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { ProfilePage } from './ProfilePage';

const ravah = { id: 1, username: 'Ravah', avatarUrl: 'https://avatars.steamstatic.com/ravah_full.jpg', role: 'User' };
const newUser = { ...ravah, username: null };

// Answers /api/users/me with `me` (null for signed out), and the username save with `save`.
function renderPage({ me = ravah, save = null } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => Promise.resolve(
    url === '/api/users/me' ? me ? Response.json(me) : new Response(null, { status: 401 }) : save,
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter>
            <ProfilePage />
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function type(username) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Username' }), { target: { value: username } });
}

describe('ProfilePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the user\'s avatar and username at the top', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Ravah' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Ravah' })).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.queryByRole('textbox', { name: 'Username' })).not.toBeInTheDocument();
  });

  it('asks a user with no username to choose one, and shows it once saved', async () => {
    renderPage({ me: newUser, save: Response.json({ ...ravah, username: 'Ravah_04' }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah_04');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'Ravah_04' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/users/me/username', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify({ username: 'Ravah_04' }),
    }));
  });

  it.each(['ra', 'Ravah Vaton', 'Rávah'])('won\'t save "%s", which breaks the rules', async (username) => {
    renderPage({ me: newUser });

    await screen.findByRole('textbox', { name: 'Username' });
    type(username);

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('says when someone already has the username, until it\'s changed', async () => {
    renderPage({ me: newUser, save: new Response(null, { status: 409 }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('That username is taken.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    type('Ravah2');
    expect(screen.queryByText('That username is taken.')).not.toBeInTheDocument();
  });

  it('shows a toast when the username can\'t be saved', async () => {
    renderPage({ me: newUser, save: new Response(null, { status: 500 }) });

    await screen.findByRole('textbox', { name: 'Username' });
    type('Ravah');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
