import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CurrentUserProvider } from '../providers/CurrentUserProvider';
import { ThemeProvider } from '../providers/ThemeProvider';
import { ToastProvider } from '../providers/ToastProvider';
import { AccountMenu } from './AccountMenu';

const ravah = { id: 1, username: 'Ravah', avatarUrl: 'https://cdn.discordapp.com/avatars/80351110224678912/ravah.png', role: 'User' };

// Answers /api/users/me with `me`, and the sign-out with `logout`.
function renderMenu({ me, logout = Promise.resolve(new Response(null, { status: 204 })), path = '/' }) {
  vi.stubGlobal('fetch', vi.fn((url) => url === '/api/users/me' ? me : logout));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter initialEntries={[path]}>
            <AccountMenu />
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function signedIn() {
  return Promise.resolve(Response.json(ravah));
}

function signedOut() {
  return Promise.resolve(new Response(null, { status: 401 }));
}

describe('AccountMenu', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows a placeholder while it checks who is signed in', () => {
    renderMenu({ me: new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading your account' })).toBeInTheDocument();
  });

  it('shows a Sign in link to Discord that comes back to the same page', async () => {
    renderMenu({ me: signedOut(), path: '/eternals/ravah?tab=lore' });

    expect(await screen.findByRole('link', { name: 'Sign in' }))
      .toHaveAttribute('href', '/api/auth/discord/login?returnUrl=%2Feternals%2Fravah%3Ftab%3Dlore');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('opens the account menu with the signed-in user\'s Discord avatar and profile link', async () => {
    renderMenu({ me: signedIn() });

    const account = await screen.findByRole('button', { name: 'Account menu for Ravah' });
    const avatar = within(account).getByRole('img', { name: 'Ravah' });
    fireEvent.click(account);

    expect(avatar).toHaveAttribute('src', ravah.avatarUrl);
    expect(avatar).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.getByRole('menuitem', { name: 'Profile' })).toHaveAttribute('href', '/profile');
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
    expect(screen.queryByText('Saved Builds')).not.toBeInTheDocument();
  });

  it('offers an admin the reports', async () => {
    renderMenu({ me: Promise.resolve(Response.json({ ...ravah, role: 'Admin' })) });

    fireEvent.click(await screen.findByRole('button', { name: 'Account menu for Ravah' }));

    expect(screen.getByRole('menuitem', { name: 'Reports' })).toHaveAttribute('href', '/reports');
  });

  it('shows just the avatar until the user has a username', async () => {
    renderMenu({ me: Promise.resolve(Response.json({ ...ravah, username: null })) });

    const account = await screen.findByRole('button', { name: 'Account menu' });
    expect(within(account).getByRole('img', { name: 'Your avatar' })).toBeInTheDocument();
    fireEvent.click(account);
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByText('Ravah')).not.toBeInTheDocument();
  });

  it('signs out and offers to sign in again', async () => {
    renderMenu({ me: signedIn() });

    fireEvent.click(await screen.findByRole('button', { name: 'Account menu for Ravah' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/auth/logout', { method: 'POST' });
  });

  it('stays signed in and shows a toast when signing out fails', async () => {
    renderMenu({ me: signedIn(), logout: Promise.resolve(new Response(null, { status: 400 })) });

    fireEvent.click(await screen.findByRole('button', { name: 'Account menu for Ravah' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    fireEvent.click(screen.getByRole('button', { name: 'Account menu for Ravah' }));
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument();
  });

  it('shows a toast and offers to sign in when the account can\'t be loaded', async () => {
    renderMenu({ me: Promise.resolve(new Response(null, { status: 400 })) });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  });
});
