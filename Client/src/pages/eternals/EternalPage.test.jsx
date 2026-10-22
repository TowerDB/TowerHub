import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/ThemeProvider';
import { ToastProvider } from '../../components/ToastProvider';
import { EternalPage } from './EternalPage';

const ravah = {
  slug: 'ravah',
  name: 'Ravah',
  title: 'The Fading Huntress',
  description: 'The memories of a bounty hunter who was caged in a Tower.',
  setBonusName: 'Distant',
  setBonusDescription: 'Ranged damage increased by 25%',
  isActive: true,
  ability: {
    name: 'Shadow Stalk',
    description: 'Vanish into the shadows.',
    mechanics: [],
    levels: [],
  },
  // In the API's order: by slot as the database declares them, then by name.
  items: [
    item('ringblade', 'Ringblade', 'Weapon'),
    item('talonflight-crossbow', 'Talonflight Crossbow', 'Weapon'),
    item('stalking-amulet', 'Stalking Amulet', 'Amulet'),
    item('shadowsmoke-crown', 'Shadowsmoke Crown', 'Crown'),
  ],
};

function item(slug, name, slot) {
  return {
    slug,
    name,
    slot,
    lore: null,
    abilities: [{ name: `${name} ability`, description: 'Does a thing.', mechanics: [], levels: [] }],
  };
}

// Videos download as they would from the server, the changelog request gets the changelog, and
// the eternal's request gets the response.
function renderPage(slug, response, changelog = []) {
  vi.stubGlobal('fetch', vi.fn((url) => (
    url.includes('.mp4')
      ? Promise.resolve(new Response('video'))
      : url.endsWith('/changelog')
        ? Promise.resolve(Response.json(changelog))
        : response
  )));
  render(
    <ThemeProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[`/eternals/${slug}`]}>
          <Routes>
            <Route path="eternals/:slug" element={<EternalPage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('EternalPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows the eternal\'s name, title and lore', async () => {
    renderPage('ravah', Promise.resolve(Response.json(ravah)));

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah' })).toBeInTheDocument();
    expect(screen.getByText('The Fading Huntress')).toBeInTheDocument();
    expect(screen.getByText(ravah.description)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/eternals/ravah', expect.anything());
  });

  it('shows the eternal\'s set bonus under its lore', async () => {
    renderPage('ravah', Promise.resolve(Response.json(ravah)));

    const heading = await screen.findByRole('heading', { level: 2, name: 'Set bonus Distant' });
    const lore = screen.getByText(ravah.description);
    expect(lore.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(heading.nextElementSibling).toHaveTextContent('Ranged damage increased by 25%');
  });

  it('titles the page after the eternal, and describes it with their title and lore', async () => {
    renderPage('ravah', Promise.resolve(Response.json(ravah)));

    await screen.findByRole('heading', { level: 1, name: 'Ravah' });
    expect(document.title).toBe('Ravah — TowerHub');
    expect(document.head.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      `Ravah, The Fading Huntress: set bonus, items and abilities. ${ravah.description}`,
    );
  });

  it('shows the aura and key art straight away, before the text loads', () => {
    renderPage('ravah', new Promise(() => {}));

    // Decorative, so they have no alt text and the presentation role.
    const [aura, keyart] = screen.getAllByRole('presentation');
    expect(aura.getAttribute('src')).toMatch(/ravah\/aura\.webp/);
    expect(keyart.getAttribute('src')).toMatch(/ravah\/keyart\.webp/);
    expect(keyart.getAttribute('srcset')).toMatch(/ravah\/keyart-small\.webp 1200w/);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });

  it('lists the crown, amulet, core ability, then weapons, with the crown chosen first', async () => {
    renderPage('ravah', Promise.resolve(Response.json(ravah)));

    const loadout = await screen.findByRole('region', { name: 'Loadout' });
    expect(within(loadout).getAllByRole('button').map((button) => button.getAttribute('aria-label')))
      .toEqual(['Shadowsmoke Crown', 'Stalking Amulet', 'Shadow Stalk', 'Ringblade', 'Talonflight Crossbow']);
    expect(within(loadout).getByRole('button', { name: 'Shadowsmoke Crown' }))
      .toHaveAttribute('aria-pressed', 'true');
    expect(within(loadout).getAllByRole('article')).toHaveLength(1);
    expect(within(loadout).getByRole('article', { name: 'Shadowsmoke Crown' })).toBeInTheDocument();
    expect(within(loadout).getByText('Video coming soon')).toBeInTheDocument();
  });

  it('shows the card for whichever icon is clicked', async () => {
    renderPage('ravah', Promise.resolve(Response.json(ravah)));

    const loadout = await screen.findByRole('region', { name: 'Loadout' });
    fireEvent.click(within(loadout).getByRole('button', { name: 'Shadow Stalk' }));

    expect(within(loadout).getByRole('article', { name: 'Shadow Stalk' })).toBeInTheDocument();
    expect(within(loadout).queryByRole('article', { name: 'Shadowsmoke Crown' })).not.toBeInTheDocument();
    expect(within(loadout).getByRole('button', { name: 'Shadow Stalk' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('plays an item\'s video from its downloaded copy', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:dancing-blade');
    renderPage('dahla', Promise.resolve(Response.json({
      ...ravah,
      slug: 'dahla',
      items: [item('dancing-blade', 'Dancing Blade', 'Weapon')],
      ability: null,
    })));

    const loadout = await screen.findByRole('region', { name: 'Loadout' });
    await waitFor(() => expect(loadout.querySelector('video')).toHaveAttribute('src', 'blob:dancing-blade'));
    expect(fetch)
      .toHaveBeenCalledWith(expect.stringMatching(/dancing-blade\/video\.mp4/), expect.anything());
    expect(within(loadout).queryByText('Video coming soon')).not.toBeInTheDocument();
  });

  it('leaves the core ability out of the loadout for an eternal without one', async () => {
    renderPage('ravah', Promise.resolve(Response.json({ ...ravah, ability: null })));

    const loadout = await screen.findByRole('region', { name: 'Loadout' });
    expect(within(loadout).getAllByRole('button')).toHaveLength(4);
    expect(within(loadout).queryByRole('button', { name: 'Shadow Stalk' })).not.toBeInTheDocument();
  });

  it('shows the changelog below the loadout once the eternal has loaded', async () => {
    renderPage('ravah', Promise.resolve(Response.json(ravah)), [
      {
        version: '0.22.0',
        releasedOn: '2026-08-25',
        subjects: [{
          kind: 'Eternal',
          slug: 'ravah',
          name: 'Ravah',
          isNew: false,
          changes: [{
            property: 'IsActive',
            kind: 'Changed',
            ability: null,
            name: null,
            unit: null,
            values: [{ level: null, before: 'false', after: 'true', runs: null }],
          }],
        }],
      },
    ]);

    const changelog = await screen.findByRole('region', { name: 'Changelog' });
    const loadout = screen.getByRole('region', { name: 'Loadout' });
    const position = loadout.compareDocumentPosition(changelog);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(changelog).getByRole('heading', { level: 3, name: '0.22.0' })).toBeInTheDocument();
    expect(within(changelog).getByText('Entered rotation')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/eternals/ravah/changelog', expect.anything());
  });

  it('shows a placeholder loadout while it loads', () => {
    renderPage('ravah', new Promise(() => {}));

    expect(screen.getByRole('progressbar', { name: 'Loading loadout' })).toBeInTheDocument();
  });

  it('leaves out the loadout for an eternal with no items or ability in the game', async () => {
    renderPage('ravah', Promise.resolve(Response.json({ ...ravah, ability: null, items: [] })));

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Loadout' })).not.toBeInTheDocument();
  });

  it('shows no art for an eternal without any', () => {
    renderPage('newcomer', new Promise(() => {}));

    expect(screen.queryAllByRole('presentation')).toHaveLength(0);
  });

  it('shows a toast when the eternal can\'t be loaded', async () => {
    renderPage('ravah', Promise.resolve(new Response(null, { status: 404 })));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith('/api/eternals/ravah/changelog', expect.anything());
  });
});
