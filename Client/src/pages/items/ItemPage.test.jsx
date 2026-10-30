import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { ItemPage } from './ItemPage';

const ringblade = {
  slug: 'ringblade',
  name: 'Ringblade',
  slot: 'Weapon',
  eternalSlug: 'ravah',
  lore: 'A blade that sings.',
  abilities: [
    { name: 'Take Flight', description: 'Throw the ring.', mechanics: [], levels: [] },
    { name: 'Recall', description: 'Call it back.', mechanics: [], levels: [] },
  ],
};

const anchor = {
  slug: 'home-anchor',
  name: 'Home Anchor',
  slot: 'Anchor',
  eternalSlug: null,
  lore: null,
  abilities: [],
};

const crown = {
  slug: 'elusive-crown',
  name: 'Elusive Crown',
  slot: 'Crown',
  eternalSlug: null,
  lore: null,
  abilities: [],
};

const changelog = [
  {
    version: '0.21.0',
    releasedOn: '2026-01-10',
    subjects: [{
      kind: 'Item',
      slug: 'ringblade',
      name: 'Ringblade',
      isNew: false,
      changes: [{
        property: 'Damage',
        kind: 'Changed',
        ability: 'Take Flight',
        name: null,
        unit: null,
        values: [{ level: null, before: '24', after: '26', runs: null }],
      }],
    }],
  },
];

const build = {
  id: 1,
  name: 'Shadow Hunter',
  author: 'Ravah',
  tags: ['Nuker'],
  publishedAt: '2026-10-15T09:00:00Z',
  items: [],
  setBonuses: [],
};

function renderPage(slug, items, patches = []) {
  vi.stubGlobal('fetch', vi.fn((url) => (
    url.endsWith('/changelog')
      ? Promise.resolve(Response.json(patches))
      : url.startsWith('/api/builds')
        ? Promise.resolve(Response.json({ items: [build], total: 1 }))
        : Promise.resolve(Response.json({ eternals: [{ slug: 'ravah', name: 'Ravah' }], items }))
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <MemoryRouter initialEntries={[`/items/${slug}`]}>
            <Routes>
              <Route path="items/:slug" element={<ItemPage />} />
            </Routes>
          </MemoryRouter>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('ItemPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the item\'s slot, eternal, name and lore', async () => {
    renderPage('ringblade', [ringblade]);

    expect(await screen.findByRole('heading', { level: 1, name: 'Ringblade' })).toBeInTheDocument();
    expect(screen.getByText('Weapon', { exact: false })).toHaveTextContent('Weapon - Ravah');
    expect(screen.getByRole('link', { name: 'Ravah' })).toHaveAttribute('href', '/eternals/ravah');
    expect(screen.getByText('A blade that sings.')).toBeInTheDocument();
  });

  it('calls an item with no eternal an echo item', async () => {
    renderPage('elusive-crown', [crown]);

    expect(await screen.findByText(/^Crown/)).toHaveTextContent('Crown - Echo Item');
  });

  it('leaves the echo item label off anchors and consumables', async () => {
    renderPage('home-anchor', [anchor]);

    expect(await screen.findByText(/^Anchor/)).toHaveTextContent(/^Anchor$/);
  });

  it('lists each of the item\'s abilities', async () => {
    renderPage('ringblade', [ringblade]);

    expect(await screen.findByRole('heading', { level: 2, name: 'Abilities' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Take Flight' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recall' })).toBeInTheDocument();
  });

  it('leaves out the abilities for an item without any', async () => {
    renderPage('home-anchor', [anchor]);

    await screen.findByRole('heading', { level: 1, name: 'Home Anchor' });

    expect(screen.queryByRole('heading', { name: 'Abilities' })).not.toBeInTheDocument();
  });

  it('lists the item\'s upgrades', async () => {
    const upgradable = {
      ...ringblade,
      abilities: [{
        name: 'Take Flight',
        description: 'Throw the ring.',
        mechanics: [],
        levels: [
          { level: 1, damageText: null, upgradeEffect: null, stats: [] },
          { level: 2, damageText: null, upgradeEffect: 'The ring pierces.', stats: [] },
        ],
      }],
    };
    renderPage('ringblade', [upgradable]);

    expect(await screen.findByRole('heading', { level: 4, name: 'Upgrades' })).toBeInTheDocument();
    expect(screen.getByText('The ring pierces.')).toBeInTheDocument();
  });

  it('leaves out the upgrades for an item without any', async () => {
    renderPage('ringblade', [ringblade]);

    await screen.findByRole('heading', { level: 1, name: 'Ringblade' });

    expect(screen.queryByRole('heading', { name: 'Upgrades' })).not.toBeInTheDocument();
  });

  it('shows what each patch changed about the item', async () => {
    renderPage('ringblade', [ringblade], changelog);

    // The skeleton has the heading too, so wait for a patch.
    expect(await screen.findByRole('heading', { level: 3, name: '0.21.0' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Changelog' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/items/ringblade/changelog', expect.anything());
  });

  it('shows the builds that use the item, trending by default, above the changelog', async () => {
    renderPage('ringblade', [ringblade], changelog);

    const feed = await screen.findByRole('region', { name: 'Builds' });
    expect(await within(feed).findByRole('heading', { name: 'Shadow Hunter' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      '/api/builds?item=ringblade&sort=trending&pageSize=3',
      expect.anything(),
    );
    expect(within(feed).getByRole('button', { name: 'Trending' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(feed).getByRole('link', { name: 'View all' }))
      .toHaveAttribute('href', '/builds?item=ringblade&sort=trending');
    const changelogSection = await screen.findByRole('region', { name: 'Changelog' });
    const position = feed.compareDocumentPosition(changelogSection);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows the not-found page for an unknown item', async () => {
    renderPage('nothing', [ringblade]);

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
  });
});
