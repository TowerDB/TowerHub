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

  it('expands one section at a time and leads with its page', async () => {
    renderNavigation();
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));

    fireEvent.click(screen.getByRole('button', { name: 'Guides' }));
    expect(screen.getByRole('link', { name: 'Browse Guides' })).toHaveAttribute('href', '/guides');
    expect(screen.getByRole('link', { name: 'General Gameplay' }))
      .toHaveAttribute('href', '/guides?category=General');

    fireEvent.click(screen.getByRole('button', { name: 'News' }));
    expect(screen.getByRole('link', { name: 'All News' })).toHaveAttribute('href', '/news');
    expect(screen.queryByRole('link', { name: 'Browse News' })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('link', { name: 'General Gameplay' })).not.toBeInTheDocument());
  });

  it('opens with the current section expanded', () => {
    renderNavigation({ path: '/items/sunder' });

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));

    expect(screen.getByRole('link', { name: 'Items' })).toHaveAttribute('href', '/items');
  });

  it('closes when a link is chosen', async () => {
    renderNavigation();
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    fireEvent.click(screen.getByRole('button', { name: 'Eternals' }));

    fireEvent.click(screen.getByRole('link', { name: /^All Eternals/ }));

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Close navigation' })).not.toBeInTheDocument());
  });
});
