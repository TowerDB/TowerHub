import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppContext } from '../../utilities/context/appContext';
import { ThemeProvider } from '../providers/ThemeProvider';
import { DesktopNavigation } from './DesktopNavigation';

// By name, as the API sends them.
const eternals = [
  ['dahla', 'Dahla'],
  ['edani', 'Edani'],
  ['grimwold', 'Grimwold'],
  ['hollow', 'Hollow'],
  ['irenna', 'Irenna'],
  ['karriv', 'Karriv'],
  ['leodin', 'Leodin'],
  ['penelope', 'Penelope'],
  ['ravah', 'Ravah'],
  ['rynshi', 'Rynshi'],
  ['shasur', 'Shasur'],
  ['tsubo', 'Tsu\'bo'],
  ['vaton', 'Vaton'],
].map(([slug, name]) => ({ slug, name }));

const loadedGame = { eternals, items: [], isLoading: false };

const trendingBuilds = {
  items: [
    { id: 7, slug: 'ravah-burst', name: 'Ravah burst', items: [{ slug: 'crown-of-thorns', name: 'Crown of Thorns' }] },
    { id: 3, slug: 'vaton-tank', name: 'Vaton tank', items: [] },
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

function press(key) {
  fireEvent.keyDown(document.activeElement, { key });
}

function renderNavigation(game = loadedGame) {
  render(
    <ThemeProvider>
      <AppContext value={game}>
        <MemoryRouter>
          <DesktopNavigation />
        </MemoryRouter>
      </AppContext>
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

  describe('menus from the keyboard', () => {
    it('opens a menu on Down or Space with its first link focused', () => {
      renderNavigation();
      const eternals = screen.getByRole('link', { name: 'Eternals' });
      const guides = screen.getByRole('link', { name: 'Guides' });

      act(() => eternals.focus());
      press('ArrowDown');
      expect(screen.getByRole('link', { name: 'Dahla' })).toHaveFocus();

      act(() => guides.focus());
      press(' ');
      expect(screen.getByRole('link', { name: 'General Gameplay' })).toHaveFocus();
      expect(screen.queryByRole('link', { name: 'Dahla' })).not.toBeInTheDocument();
    });

    it('moves within a column on Up and Down and between columns on Left and Right', () => {
      renderNavigation();

      act(() => screen.getByRole('link', { name: 'Eternals' }).focus());
      press('ArrowDown');
      press('ArrowDown');
      expect(screen.getByRole('link', { name: 'Edani' })).toHaveFocus();

      press('ArrowRight');
      expect(screen.getByRole('link', { name: 'Karriv' })).toHaveFocus();
      press('ArrowRight');
      expect(screen.getByRole('link', { name: 'Rynshi' })).toHaveFocus();

      press('ArrowDown');
      press('ArrowDown');
      expect(screen.getByRole('link', { name: 'Tsu\'bo' })).toHaveFocus();
      press('ArrowRight');
      expect(screen.getByRole('link', { name: 'Vaton' })).toHaveFocus();
      press('ArrowRight');
      expect(screen.getByRole('link', { name: 'Vaton' })).toHaveFocus();
      press('ArrowLeft');
      expect(screen.getByRole('link', { name: 'Ravah' })).toHaveFocus();
    });

    it('holds the eternals\' place while the game data loads', () => {
      renderNavigation({ eternals: null, items: null, isLoading: true });

      act(() => screen.getByRole('link', { name: 'Eternals' }).focus());
      press('ArrowDown');

      expect(screen.getByRole('progressbar', { name: 'Loading links' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Dahla' })).not.toBeInTheDocument();
    });

    it('skips coming soon links, and columns left with none', () => {
      renderNavigation();

      act(() => screen.getByRole('link', { name: 'Explore' }).focus());
      press('ArrowDown');
      expect(screen.getByRole('link', { name: 'Items' })).toHaveFocus();

      press('ArrowDown');
      expect(screen.getByRole('link', { name: 'Monsters' })).toHaveFocus();
      press('ArrowDown');
      expect(screen.getByRole('link', { name: 'Maps' })).toHaveFocus();
      press('ArrowRight');
      expect(screen.getByRole('link', { name: 'Join our Discord' })).toHaveFocus();
    });

    it('closes the menu and focuses its link on Up from the top of a column, or Escape', () => {
      renderNavigation();
      const eternals = screen.getByRole('link', { name: 'Eternals' });

      act(() => eternals.focus());
      press('ArrowDown');
      press('ArrowRight');
      press('ArrowUp');
      expect(eternals).toHaveFocus();
      expect(screen.queryByRole('link', { name: 'Irenna' })).not.toBeInTheDocument();

      press('ArrowDown');
      press('ArrowDown');
      press('Escape');
      expect(eternals).toHaveFocus();
      expect(screen.queryByRole('link', { name: 'Edani' })).not.toBeInTheDocument();
    });

    it('closes the menu once focus moves outside it, but not when it moves to nothing', () => {
      renderNavigation();

      act(() => screen.getByRole('link', { name: 'Eternals' }).focus());
      press('ArrowDown');
      fireEvent.focusOut(document.activeElement, { relatedTarget: null });
      expect(screen.getByRole('link', { name: 'Dahla' })).toHaveFocus();

      act(() => screen.getByRole('link', { name: 'Builds' }).focus());
      expect(screen.queryByRole('link', { name: 'Dahla' })).not.toBeInTheDocument();
    });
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
      expect(first).toHaveAttribute('href', '/builds/ravah-burst');
      expect(first.textContent).toBe('1Ravah burst');
      expect(second).toHaveAttribute('href', '/builds/vaton-tank');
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
