import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { ItemsPage } from './ItemsPage';

function item(slug, name, slot, eternalSlug = null, abilities = []) {
  return { slug, name, slot, eternalSlug, lore: null, abilities };
}

const game = {
  eternals: [{ slug: 'ravah', name: 'Ravah' }],
  items: [
    item('ringblade', 'Ringblade', 'Weapon', 'ravah', [
      { name: 'Take Flight', mechanics: [{ name: 'Bleed', definition: 'Loses health.', unlockedAtLevel: 1 }] },
    ]),
    item('stalking-amulet', 'Stalking Amulet', 'Amulet', 'ravah'),
    item('elusive-crown', 'Elusive Crown', 'Crown'),
  ],
};

function renderPage(response) {
  vi.stubGlobal('fetch', vi.fn(() => response));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <MemoryRouter>
            <ItemsPage />
          </MemoryRouter>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('ItemsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows placeholder rows while the items load', () => {
    renderPage(new Promise(() => {}));

    expect(screen.getByRole('progressbar', { name: 'Loading items' })).toBeInTheDocument();
  });

  it('lists every item with its slot and eternal, keeping the API\'s order', async () => {
    renderPage(Promise.resolve(Response.json(game)));

    const links = await screen.findAllByRole('link');

    expect(links.map((link) => link.getAttribute('href')))
      .toEqual(['/items/ringblade', '/items/stalking-amulet', '/items/elusive-crown']);
    expect(within(links[0]).getByText('Weapon')).toBeInTheDocument();
    expect(within(links[0]).getByText('Ravah')).toBeInTheDocument();
    expect(within(links[2]).getByText('None')).toBeInTheDocument();
    expect(within(links[0]).getByText('Bleed')).toBeInTheDocument();
  });

  it('loads the icons of the top rows at once and the rest lazily', async () => {
    // Slugs with icons, as an icon shows only for one that has a file.
    const slugs = [
      'ringblade', 'ripper-blades', 'boom-chakas', 'charged-rings', 'dancing-blade', 'darkling-staff',
      'eclipse-hammer', 'flaming-lantern', 'fury-bracers', 'glint-spear', 'looking-glass', 'sneklan',
    ];
    renderPage(Promise.resolve(Response.json({
      ...game,
      items: slugs.map((slug) => item(slug, slug, 'Weapon')),
    })));

    const links = await screen.findAllByRole('link');
    const loadings = links.map((link) => link.querySelector('img')?.getAttribute('loading'));

    expect(loadings).toEqual([...Array(10).fill('eager'), 'lazy', 'lazy']);
  });

  it('narrows the list by a search', async () => {
    renderPage(Promise.resolve(Response.json(game)));
    await screen.findAllByRole('link');

    fireEvent.change(screen.getByLabelText('Search items'), { target: { value: 'amulet' } });

    await waitFor(() => expect(screen.getAllByRole('link')).toHaveLength(1));
    expect(screen.getByRole('link')).toHaveAttribute('href', '/items/stalking-amulet');
  });

  it('shows a toast when the items can\'t be loaded', async () => {
    renderPage(Promise.resolve(new Response(null, { status: 500 })));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
