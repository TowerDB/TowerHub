import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { EternalsPage } from './EternalsPage';

function eternal(slug, name, isActive) {
  return { slug, name, title: `${name}'s title`, isActive };
}

function renderPage(response) {
  vi.stubGlobal('fetch', vi.fn(() => response));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <MemoryRouter>
            <EternalsPage />
          </MemoryRouter>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('EternalsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows placeholder cards while the eternals load', () => {
    renderPage(new Promise(() => {}));

    expect(screen.getByRole('progressbar', { name: 'Loading eternals' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('lists every eternal in one grid, with those out of rotation last, keeping the API\'s order', async () => {
    renderPage(Promise.resolve(Response.json({
      eternals: [
        eternal('leodin', 'Leodin', false),
        eternal('ravah', 'Ravah', true),
        eternal('tsubo', 'Tsu\'bo', false),
        eternal('vaton', 'Vaton', true),
      ],
      items: [],
    })));

    const grid = await screen.findByRole('list');

    expect(fetch).toHaveBeenCalledWith('/api/system/gamedata', expect.anything());
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(grid).getAllByRole('link').map((link) => link.getAttribute('href')))
      .toEqual(['/eternals/ravah', '/eternals/vaton', '/eternals/leodin', '/eternals/tsubo']);
  });

  it('shows a toast when the eternals can\'t be loaded', async () => {
    renderPage(Promise.resolve(new Response(null, { status: 500 })));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
