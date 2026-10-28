import { fireEvent, render, screen } from '@testing-library/react';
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
  it('links the five sections and omits Home', () => {
    renderNavigation();

    const names = screen.getAllByRole('link').map((link) => link.textContent);
    expect(names).toEqual(['Eternals', 'Builds', 'Guides', 'Explore', 'News']);
    expect(screen.getByRole('link', { name: 'Builds' })).toHaveAttribute('href', '/builds');
  });

  it('keeps one link in the Tab order and moves between links with the arrow keys', () => {
    renderNavigation();
    const eternals = screen.getByRole('link', { name: 'Eternals' });
    const builds = screen.getByRole('link', { name: 'Builds' });
    const news = screen.getByRole('link', { name: 'News' });

    expect(eternals).toHaveAttribute('tabindex', '0');
    expect(builds).toHaveAttribute('tabindex', '-1');

    eternals.focus();
    fireEvent.keyDown(eternals, { key: 'ArrowRight' });
    expect(builds).toHaveFocus();
    expect(builds).toHaveAttribute('tabindex', '0');
    expect(eternals).toHaveAttribute('tabindex', '-1');

    fireEvent.keyDown(builds, { key: 'ArrowLeft' });
    fireEvent.keyDown(eternals, { key: 'ArrowLeft' });
    expect(news).toHaveFocus();

    fireEvent.keyDown(news, { key: 'Home' });
    expect(eternals).toHaveFocus();
    fireEvent.keyDown(eternals, { key: 'End' });
    expect(news).toHaveFocus();
  });
});
