import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/ThemeProvider';
import { ToastProvider } from '../../components/ToastProvider';
import { EternalsPage } from './EternalsPage';

function eternal(slug, name, isActive) {
  return { slug, name, title: `${name}'s title`, isActive };
}

function renderPage(response) {
  vi.stubGlobal('fetch', vi.fn(() => response));
  render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter>
          <EternalsPage />
        </MemoryRouter>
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
    renderPage(Promise.resolve(Response.json([
      eternal('leodin', 'Leodin', false),
      eternal('ravah', 'Ravah', true),
      eternal('tsubo', 'Tsu\'bo', false),
      eternal('vaton', 'Vaton', true),
    ])));

    const grid = await screen.findByRole('list');

    expect(fetch).toHaveBeenCalledWith('/api/eternals', expect.anything());
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(within(grid).getAllByRole('link').map((link) => link.getAttribute('href')))
      .toEqual(['/eternals/ravah', '/eternals/vaton', '/eternals/leodin', '/eternals/tsubo']);
  });

  it('shows a toast when the eternals can\'t be loaded', async () => {
    renderPage(Promise.resolve(new Response(null, { status: 500 })));

    expect(await screen.findByRole('alert')).toHaveTextContent('The eternals couldn\'t be loaded');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
