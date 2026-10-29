import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { MobileNavigation } from './MobileNavigation';

function renderNavigation({ path = '/' } = {}) {
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <MobileNavigation />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('MobileNavigation', () => {
  it('opens the drawer and closes it with the close button', async () => {
    renderNavigation();

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close navigation' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Close navigation' })).not.toBeInTheDocument());
  });

  it('lists home and the five sections as links', () => {
    renderNavigation();
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));

    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Eternals' })).toHaveAttribute('href', '/eternals');
    expect(screen.getByRole('link', { name: 'Builds' })).toHaveAttribute('href', '/builds');
    expect(screen.getByRole('link', { name: 'Guides' })).toHaveAttribute('href', '/guides');
    expect(screen.getByRole('link', { name: 'Explore' })).toHaveAttribute('href', '/explore');
    expect(screen.getByRole('link', { name: 'News' })).toHaveAttribute('href', '/news');
  });

  it('closes when a link is chosen', async () => {
    renderNavigation();
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));

    fireEvent.click(screen.getByRole('link', { name: 'Eternals' }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Close navigation' })).not.toBeInTheDocument());
  });
});
