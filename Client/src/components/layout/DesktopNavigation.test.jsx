import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { DesktopNavigation } from './DesktopNavigation';

function renderNavigation(path = '/') {
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <DesktopNavigation />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe('DesktopNavigation', () => {
  it('omits Home from the primary navigation', () => {
    renderNavigation();

    expect(screen.queryByRole('link', { name: 'Home' })).not.toBeInTheDocument();
  });

  it('marks the active section, including Items under Wiki', () => {
    renderNavigation('/items');

    expect(screen.getByRole('link', { name: 'Wiki' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens a menu by click, moves through menu items with arrow keys, and restores focus on Escape', () => {
    renderNavigation();

    const trigger = screen.getByRole('button', { name: 'Open Guides menu' });
    fireEvent.click(trigger);

    const menu = screen.getByRole('menu', { name: 'Guides menu' });
    const firstItem = within(menu).getByRole('menuitem', { name: 'General Gameplay' });
    const secondItem = within(menu).getByRole('menuitem', { name: 'Eternal Guides' });
    expect(within(menu).queryByRole('menuitem', { name: /Progression Guides|Featured guide/ }))
      .not.toBeInTheDocument();
    expect(firstItem).toHaveFocus();

    fireEvent.keyDown(firstItem, { key: 'ArrowDown' });
    expect(secondItem).toHaveFocus();

    fireEvent.keyDown(secondItem, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
