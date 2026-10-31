import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { BuildPage } from './BuildPage';

function item(slug, name, slot, details = {}) {
  return {
    slug,
    name,
    slot,
    eternalSlug: null,
    description: null,
    lore: null,
    maxStackCount: 1,
    abilities: [],
    ...details,
  };
}

const crown = item('shadowsmoke-crown', 'Shadowsmoke Crown', 'Crown', { eternalSlug: 'ravah' });
const amulet = item('stalking-amulet', 'Stalking Amulet', 'Amulet', { eternalSlug: 'ravah' });
const crossbow = item('talonflight-crossbow', 'Talonflight Crossbow', 'Weapon', { eternalSlug: 'ravah' });
const ringblade = item('ringblade', 'Ringblade', 'Weapon', { eternalSlug: 'ravah' });
const lastWish = item('last-wish', 'Last Wish', 'Anchor', { description: 'Revive with 100 health.' });
const potion = item('health-potion', 'Health Potion', 'Consumable', { maxStackCount: 4 });
const healingMist = item('healing-mist', 'Healing Mist', 'Consumable');

const gameItems = [crown, amulet, crossbow, ringblade, lastWish, potion];
const eternals = [{ slug: 'ravah', name: 'Ravah', title: 'The Fading Huntress', isActive: true }];

const shadowHunter = {
  id: 7,
  slug: 'shadow-hunter',
  name: 'Shadow Hunter',
  summary: 'Pick targets off\nfrom the smoke.',
  authorId: 1,
  author: 'NightOwl',
  tags: ['Mobile', 'Nuker'],
  patch: '0.23.0a',
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  loadout: {
    crown,
    amulet,
    firstWeapon: crossbow,
    secondWeapon: ringblade,
    anchor: lastWish,
    consumable: potion,
  },
  setBonuses: [
    {
      eternalSlug: 'ravah',
      eternalName: 'Ravah',
      name: 'Predator Instinct',
      description: 'Ranged damage increased by 25%.',
    },
  ],
  changes: [],
  unavailableItems: [],
  outOfRotationItems: [],
  canEdit: false,
};

const potionChanges = {
  kind: 'Item',
  slug: 'health-potion',
  name: 'Health Potion',
  isNew: false,
  changes: [
    {
      property: 'MaxStackCount',
      kind: 'Changed',
      ability: null,
      name: null,
      unit: null,
      values: [{ level: null, before: '3', after: '4', runs: null }],
    },
  ],
};

const author = { id: 1, username: 'NightOwl', avatarUrl: null, role: 'User', isBanned: false };

// Answers each request from `api`, keyed by method and path. The build is the Shadow Hunter
// unless given, and /api/users/me is signed out unless `me` is given.
function renderPage({ build = shadowHunter, me, api = {}, path = '/builds/shadow-hunter' } = {}) {
  const routes = {
    'GET /api/system/gamedata': ok({ eternals, items: gameItems }),
    'GET /api/users/me': me ? ok(me) : status(401),
    'GET /api/builds/shadow-hunter': ok(build),
    'GET /api/comments/builds/7?page=1': ok({ items: [], total: 0, count: 0 }),
    'GET /api/ratings/builds/7': ok({ average: null, count: 0, mine: null, canRate: false }),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => (
    routes[`${options.method ?? 'GET'} ${url}`] ?? status(404)
  )()));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="builds" element={<p>All builds</p>} />
                <Route path="builds/:slug" element={<BuildPage />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function ok(data, code = 200) {
  return () => Promise.resolve(Response.json(data, { status: code }));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

function sentBody(method, url) {
  const [, options] = fetch.mock.calls.find(([calledUrl, calledOptions]) => (
    calledUrl === url && calledOptions?.method === method
  ));
  return JSON.parse(options.body);
}

async function settle() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

describe('BuildPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lists the set bonuses of the build, each linking to its eternal', async () => {
    renderPage();

    const section = await screen.findByRole('region', { name: 'Set bonuses' });
    expect(within(section).getByText('Predator Instinct')).toBeInTheDocument();
    expect(within(section).getByText('Ranged damage increased by 25%.')).toBeInTheDocument();
    expect(within(section).getByRole('link', { name: 'Ravah' })).toHaveAttribute('href', '/eternals/ravah');
  });

  it('leaves out the set bonuses when the build has none', async () => {
    renderPage({ build: { ...shadowHunter, setBonuses: [] } });

    await screen.findByRole('heading', { level: 1, name: 'Shadow Hunter' });
    expect(screen.queryByRole('region', { name: 'Set bonuses' })).not.toBeInTheDocument();
  });

  it('shows the build\'s date, author, name, tags and summary', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Shadow Hunter' })).toBeInTheDocument();
    const date = screen.getByText(formatDate(shadowHunter.publishedAt));
    expect(date.tagName).toBe('TIME');
    expect(date).toHaveAttribute('datetime', toIsoDate(shadowHunter.publishedAt));
    expect(screen.queryByText(/Patch 0.23.0a/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'NightOwl' })).toHaveAttribute('href', '/users/1');
    expect(screen.getByText('Mobile')).toBeInTheDocument();
    expect(screen.getByText('Nuker')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Summary' });
    expect(within(summary).getByText(/Pick targets off/).textContent).toBe('Pick targets off\nfrom the smoke.');
  });

  it('renders the summary as Markdown', async () => {
    renderPage({ build: { ...shadowHunter, summary: '**Stay** hidden.' } });

    const summary = await screen.findByRole('region', { name: 'Summary' });
    expect(within(summary).getByText('Stay').tagName).toBe('STRONG');
  });

  it('says when the build was last edited', async () => {
    renderPage({ build: { ...shadowHunter, updatedAt: '2026-10-05T09:00:00Z' } });

    const updated = await screen.findByText(formatDate('2026-10-05T09:00:00Z'));
    expect(updated.parentElement).toHaveTextContent(`Updated ${formatDate('2026-10-05T09:00:00Z')}`);
  });

  it('shows the gear, then the consumables, with the chosen item\'s card', async () => {
    renderPage();

    const loadout = await screen.findByRole('region', { name: 'Loadout' });
    expect(within(loadout).getByRole('heading', { level: 3, name: 'Gear' })).toBeInTheDocument();
    expect(within(loadout).getByRole('heading', { level: 3, name: 'Consumables' })).toBeInTheDocument();
    expect(within(loadout).getAllByRole('button').map((button) => button.getAttribute('aria-label')))
      .toEqual(['Shadowsmoke Crown', 'Stalking Amulet', 'Talonflight Crossbow', 'Ringblade', 'Last Wish', 'Health Potion']);
    expect(within(loadout).getByRole('article', { name: 'Shadowsmoke Crown' })).toBeInTheDocument();

    fireEvent.click(within(loadout).getByRole('button', { name: 'Last Wish' }));

    const card = within(loadout).getByRole('article', { name: 'Last Wish' });
    expect(within(card).getByText('Revive with 100 health.')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Last Wish' })).toHaveAttribute('href', '/items/last-wish');
  });

  it('shows no alert for a build that\'s up to date', async () => {
    renderPage();

    await screen.findByRole('heading', { level: 1, name: 'Shadow Hunter' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('warns of an outdated build, and lists what has changed in its tooltip', async () => {
    renderPage({ build: { ...shadowHunter, patch: '0.20b', changes: [potionChanges] } });

    fireEvent.click(await screen.findByText('This build is out of date'));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('Changed since patch 0.20b');
    expect(within(tooltip).getByText('Health Potion')).toBeInTheDocument();
    expect(within(tooltip).getByText('Max stack')).toBeInTheDocument();
    expect(within(tooltip).getByText('3').parentElement).toHaveTextContent('3→4');
  });

  it('marks a build with items no longer in the game as obsolete', async () => {
    renderPage({ build: { ...shadowHunter, unavailableItems: ['Healing Mist', 'Rescue'] } });

    expect(await screen.findByRole('alert')).toHaveTextContent('This build uses items that are no longer in game');
  });

  it('marks a build unavailable, and names the items of eternals out of rotation', async () => {
    renderPage({ build: { ...shadowHunter, outOfRotationItems: ['Eclipse Hammer', 'Glint Spear'] } });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The following items belong to eternals that are out of rotation: Eclipse Hammer, Glint Spear',
    );
  });

  it('marks a removed item\'s card obsolete, without a link to its page', async () => {
    renderPage({
      build: {
        ...shadowHunter,
        loadout: { ...shadowHunter.loadout, consumable: healingMist },
        unavailableItems: ['Healing Mist'],
      },
    });

    const loadout = await screen.findByRole('region', { name: 'Loadout' });
    fireEvent.click(within(loadout).getByRole('button', { name: 'Healing Mist' }));
    const card = within(loadout).getByRole('article', { name: 'Healing Mist' });

    expect(within(card).queryByRole('link')).not.toBeInTheDocument();
    fireEvent.mouseOver(within(card).getByRole('img', { name: 'This item has been removed from the game' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('This item has been removed from the game');
  });

  it('copies the build\'s link to share it, where the device has no share sheet', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText } });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Share build' }));

    expect(await screen.findByText('Link copied.')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/builds/shadow-hunter`);
  });

  it('opens the share sheet where the device has one', async () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, share });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Share build' }));
    await settle();

    expect(share).toHaveBeenCalledWith({ title: 'Shadow Hunter', url: `${window.location.origin}/builds/shadow-hunter` });
  });

  it('shows a skeleton while the build loads', () => {
    renderPage({ api: { 'GET /api/builds/shadow-hunter': () => new Promise(() => {}) } });

    expect(screen.getByRole('progressbar', { name: 'Loading build' })).toBeInTheDocument();
  });

  it('shows the not found page for a build that doesn\'t exist', async () => {
    renderPage({ api: { 'GET /api/builds/shadow-hunter': status(404) } });

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
  });

  it('links back to all the builds', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('link', { name: 'All builds' }));

    expect(await screen.findByText('All builds', { selector: 'p' })).toBeInTheDocument();
  });

  it('offers editing only to someone who can edit the build', async () => {
    renderPage({ me: author });

    await screen.findByRole('heading', { level: 1, name: 'Shadow Hunter' });
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('edits the build in place, and shows it as saved', async () => {
    const saved = { ...shadowHunter, name: 'Smoke and Mirrors', updatedAt: '2026-10-05T09:00:00Z', canEdit: true };
    renderPage({
      build: { ...shadowHunter, canEdit: true },
      me: author,
      api: { 'PUT /api/builds/7': ok(saved) },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByRole('textbox', { name: /^Name/ }), { target: { value: ' Smoke and Mirrors ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Smoke and Mirrors' })).toBeInTheDocument();
    expect(sentBody('PUT', '/api/builds/7')).toEqual({
      name: 'Smoke and Mirrors',
      summary: 'Pick targets off\nfrom the smoke.',
      tags: ['Mobile', 'Nuker'],
      crownSlug: 'shadowsmoke-crown',
      amuletSlug: 'stalking-amulet',
      firstWeaponSlug: 'talonflight-crossbow',
      secondWeaponSlug: 'ringblade',
      anchorSlug: 'last-wish',
      consumableSlug: 'health-potion',
    });
  });

  it('warns the editor of an out-of-date build that saving locks it to the current patch', async () => {
    renderPage({
      build: { ...shadowHunter, patch: '0.20b', changes: [potionChanges], canEdit: true },
      me: author,
      path: '/builds/shadow-hunter?edit=true',
    });

    const notice = /created on patch 0.20b and is currently outdated/;
    expect(await screen.findByText(notice)).toBeInTheDocument();
    expect(screen.getByText('This build is out of date')).toBeInTheDocument();
  });

  it('asks the editor to replace an item that has been removed from the game', async () => {
    renderPage({
      build: {
        ...shadowHunter,
        loadout: { ...shadowHunter.loadout, consumable: healingMist },
        unavailableItems: ['Healing Mist'],
        canEdit: true,
      },
      me: author,
      path: '/builds/shadow-hunter?edit=true',
    });

    const picker = await screen.findByRole('combobox', { name: /^Healing consumable/ });
    expect(picker).toHaveValue('Healing Mist');
    expect(screen.getByText('This item has been removed from the game. Choose another.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });
});
