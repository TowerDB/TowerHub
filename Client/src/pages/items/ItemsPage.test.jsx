import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { ItemsPage } from './ItemsPage';

function item(slug, name, slot, eternalSlug = null, mechanics = []) {
  const eternalName = eternalSlug ? 'Ravah' : null;
  return { slug, name, slot, eternalSlug, eternalName, mechanics };
}

const bleed = { name: 'Bleed', definition: 'Loses health.', unlockedAtLevel: 1 };
const allItems = [
  item('ringblade', 'Ringblade', 'Weapon', 'ravah', [bleed]),
  item('stalking-amulet', 'Stalking Amulet', 'Amulet', 'ravah'),
  item('elusive-crown', 'Elusive Crown', 'Crown'),
];

// What the filters are built from: each slot, eternal and mechanic the game has.
const game = {
  eternals: [{ slug: 'ravah', name: 'Ravah' }],
  items: [
    { slug: 'ringblade', slot: 'Weapon', abilities: [{ mechanics: [bleed] }] },
    { slug: 'stalking-amulet', slot: 'Amulet', abilities: [] },
  ],
};

// Answers the game with `game` and each request for items with `items`, or with `response`.
function renderPage({ items = allItems, response } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => {
    if (url === '/api/system/gamedata') {
      return Promise.resolve(Response.json(game));
    }

    return response ?? Promise.resolve(Response.json({ items, total: items.length }));
  }));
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
    renderPage({ response: new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading items' })).toBeInTheDocument();
  });

  it('lists every item with its slot and eternal, keeping the API\'s order', async () => {
    renderPage();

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
    renderPage({ items: slugs.map((slug) => item(slug, slug, 'Weapon')) });

    const links = await screen.findAllByRole('link');
    const loadings = links.map((link) => link.querySelector('img')?.getAttribute('loading'));

    expect(loadings).toEqual([...Array(10).fill('eager'), 'lazy', 'lazy']);
  });

  it('asks the API for the items a search finds', async () => {
    renderPage();
    await screen.findAllByRole('link');

    fireEvent.change(screen.getByLabelText('Search items'), { target: { value: ' amulet ' } });

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/items?search=amulet&page=1&pageSize=20',
      expect.anything(),
    ));
  });

  it('asks the API for the items of the slot and eternal chosen', async () => {
    renderPage();
    await screen.findAllByRole('link');
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));

    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Slot/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Weapon' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Eternal/ }));
    fireEvent.click(await screen.findByRole('option', { name: 'Ravah' }));

    await waitFor(() => expect(fetch).toHaveBeenCalledWith(
      '/api/items?slot=Weapon&eternal=ravah&page=1&pageSize=20',
      expect.anything(),
    ));
  });

  it('shows a toast when the items can\'t be loaded', async () => {
    renderPage({ response: Promise.resolve(new Response(null, { status: 500 })) });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });
});
