import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../providers/ThemeProvider';
import { DesktopNavigation } from './DesktopNavigation';

const trendingBuilds = {
  items: [
    { id: 7, name: 'Ravah burst', items: [{ slug: 'crown-of-thorns', name: 'Crown of Thorns' }] },
    { id: 3, name: 'Vaton tank', items: [] },
  ],
  total: 2,
};

function stubBuilds() {
  const fetchMock = vi.fn(() => Promise.resolve(Response.json(trendingBuilds)));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function wait(ms) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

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

  describe('menus', () => {
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
    });

    it('opens a menu once the pointer rests on its link, and closes it a moment after leaving', async () => {
      vi.useFakeTimers();
      renderNavigation();
      const eternals = screen.getByRole('link', { name: 'Eternals' });

      fireEvent.mouseEnter(eternals);
      await wait(149);
      expect(screen.queryByRole('link', { name: 'Ravah' })).not.toBeInTheDocument();

      await wait(1);
      expect(screen.getByRole('link', { name: 'Ravah' })).toHaveAttribute('href', '/eternals/ravah');

      fireEvent.mouseLeave(eternals);
      await wait(250);
      expect(screen.queryByRole('link', { name: 'Ravah' })).not.toBeInTheDocument();
    });

    it('keeps only one menu open, switching straight to the next', async () => {
      vi.useFakeTimers();
      renderNavigation();
      const eternals = screen.getByRole('link', { name: 'Eternals' });
      const guides = screen.getByRole('link', { name: 'Guides' });

      fireEvent.mouseEnter(eternals);
      await wait(150);
      fireEvent.mouseLeave(eternals);
      fireEvent.mouseEnter(guides);

      expect(screen.getByRole('link', { name: 'General Gameplay' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Ravah' })).not.toBeInTheDocument();
    });

    it('shows section titles and opens outside links in a new tab', async () => {
      vi.useFakeTimers();
      renderNavigation();

      fireEvent.mouseEnter(screen.getByRole('link', { name: 'Explore' }));
      await wait(150);

      expect(screen.getByText('Database')).toBeInTheDocument();
      expect(screen.getByText('Community & Resources')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Join our Discord' })).toHaveAttribute('target', '_blank');
      expect(screen.getByRole('link', { name: 'Items' })).not.toHaveAttribute('target');
    });

    it('closes the menu when one of its links is followed', async () => {
      vi.useFakeTimers();
      renderNavigation();

      fireEvent.mouseEnter(screen.getByRole('link', { name: 'Eternals' }));
      await wait(150);
      fireEvent.click(screen.getByRole('link', { name: 'Ravah' }));

      expect(screen.queryByRole('link', { name: 'Ravah' })).not.toBeInTheDocument();
    });

    it('loads trending builds the first time the Builds menu opens, and only then', async () => {
      vi.useFakeTimers();
      const fetchMock = stubBuilds();
      renderNavigation();
      const builds = screen.getByRole('link', { name: 'Builds' });
      expect(fetchMock).not.toHaveBeenCalled();

      fireEvent.mouseEnter(builds);
      await wait(150);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][0]).toBe('/api/builds?sort=trending&pageSize=3');
      const first = screen.getByRole('link', { name: /Ravah burst/ });
      const second = screen.getByRole('link', { name: /Vaton tank/ });
      expect(first).toHaveAttribute('href', '/builds/7');
      expect(first.textContent).toBe('1Ravah burst');
      expect(second).toHaveAttribute('href', '/builds/3');
      expect(second.textContent).toBe('2Vaton tank');

      fireEvent.mouseLeave(builds);
      await wait(250);
      fireEvent.mouseEnter(builds);
      await wait(150);

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('link', { name: /Ravah burst/ })).toBeInTheDocument();
    });
  });
});
