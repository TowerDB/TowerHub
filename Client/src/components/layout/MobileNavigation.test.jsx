import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { MobileNavigation } from './MobileNavigation';

function renderNavigation({ path = '/', onNavigate = vi.fn() } = {}) {
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <MobileNavigation open eternals={[]} onNavigate={onNavigate} />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return onNavigate;
}

describe('MobileNavigation', () => {
  it('omits Home and opens Builds by default', async () => {
    renderNavigation();

    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
    expect(await screen.findByRole('link', { name: /All Builds/ })).toHaveAttribute('href', '/builds');
  });

  it('expands another section and closes navigation when a destination is chosen', async () => {
    const onNavigate = renderNavigation();

    fireEvent.click(screen.getByRole('button', { name: 'Expand Guides' }));
    const category = await screen.findByRole('link', { name: 'General Gameplay' });
    expect(screen.queryByRole('link', { name: /Progression Guides|Featured guide/ }))
      .not.toBeInTheDocument();
    fireEvent.click(category);

    expect(onNavigate).toHaveBeenCalledOnce();
  });
});
