import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { NewBuildPage } from './NewBuildPage';

function item(slug, name, slot) {
  return {
    slug,
    name,
    slot,
    eternalSlug: null,
    description: null,
    lore: null,
    maxStackCount: 1,
    abilities: [],
  };
}

const items = [
  item('shadowsmoke-crown', 'Shadowsmoke Crown', 'Crown'),
  item('vanish-crown', 'Vanish Crown', 'Crown'),
  item('stalking-amulet', 'Stalking Amulet', 'Amulet'),
  item('ringblade', 'Ringblade', 'Weapon'),
  item('talonflight-crossbow', 'Talonflight Crossbow', 'Weapon'),
  item('throwing-knives', 'Throwing Knives', 'Weapon'),
  item('last-wish', 'Last Wish', 'Anchor'),
  item('health-potion', 'Health Potion', 'Consumable'),
];

const user = { id: 1, username: 'NightOwl', avatarUrl: null, role: 'User', isBanned: false };
const creator = { ...user, role: 'Creator' };

function ok(data, status = 200) {
  return () => Promise.resolve(Response.json(data, { status }));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

// Answers each request from `api`, keyed by method and path, and anything else with a 404.
function renderPage(api = {}) {
  const routes = {
    'GET /api/users/me': ok(user),
    'GET /api/system/gamedata': ok({ eternals: [], items }),
    'GET /api/mechanics': ok([]),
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
            <MemoryRouter initialEntries={['/builds/new']}>
              <Routes>
                <Route path="builds" element={<p>All builds</p>} />
                <Route path="builds/new" element={<NewBuildPage />} />
                <Route path="builds/:slug" element={<SavedBuild />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function SavedBuild() {
  const { slug } = useParams();
  return <p>Build {slug}</p>;
}

// Types into a slot, which lists items only after a pause and at least 3 characters.
function typeInto(label, text) {
  const combobox = screen.getByRole('combobox', { name: new RegExp(`^${label}`) });
  fireEvent.focus(combobox);
  fireEvent.change(combobox, { target: { value: text } });
}

function options() {
  return within(screen.getByRole('listbox')).getAllByRole('option').map((option) => option.textContent);
}

async function chooseItem(label, name) {
  typeInto(label, name);
  fireEvent.click(await screen.findByRole('option', { name }));
}

async function fillLoadout() {
  await chooseItem('Crown', 'Shadowsmoke Crown');
  await chooseItem('Amulet', 'Stalking Amulet');
  await chooseItem('First weapon', 'Talonflight Crossbow');
  await chooseItem('Second weapon', 'Ringblade');
  await chooseItem('Anchor', 'Last Wish');
  await chooseItem('Healing consumable', 'Health Potion');
}

describe('NewBuildPage', () => {
  it('lists a slot’s items only once 3 characters are typed, after a pause', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    typeInto('Crown', 'va');
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(screen.queryByRole('option')).not.toBeInTheDocument();
    expect(screen.getByText('Type at least 3 characters')).toBeInTheDocument();

    typeInto('Crown', 'vanish');
    await waitFor(() => expect(options()).toEqual(['Vanish Crown']));
  });

  it('lists every anchor and consumable before anything is typed', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /^Anchor/ }));
    await waitFor(() => expect(options()).toEqual(['Last Wish']));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['a visitor who isn\'t signed in', { 'GET /api/users/me': status(401) }],
    ['a user without a username', { 'GET /api/users/me': ok({ ...user, username: null }) }],
    ['a banned user', { 'GET /api/users/me': ok({ ...user, isBanned: true }) }],
  ])('shows %s the not found page', async (label, api) => {
    renderPage(api);

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
  });

  it('offers only the items that fit each slot', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    typeInto('Crown', 'crown');

    await waitFor(() => expect(options()).toEqual(['Shadowsmoke Crown', 'Vanish Crown']));
  });

  it('never offers the same weapon twice', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    await chooseItem('First weapon', 'Talonflight Crossbow');
    typeInto('Second weapon', 'r');
    typeInto('Second weapon', 'ing');
    typeInto('Second weapon', 'ringblade');
    await waitFor(() => expect(options()).toEqual(['Ringblade']));
    typeInto('Second weapon', 'talon');
    await waitFor(() => expect(screen.getByText('No items found')).toBeInTheDocument());
  });

  it('allows at most three tags', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    fireEvent.click(screen.getByRole('button', { name: 'Nuker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    fireEvent.click(screen.getByRole('button', { name: 'Frontline' }));

    expect(screen.getByRole('button', { name: 'Nuker' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Utility' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('can\'t publish until the build has a name, a summary and every item', async () => {
    renderPage();

    const publish = await screen.findByRole('button', { name: 'Publish' });
    fireEvent.change(screen.getByRole('textbox', { name: /^Name/ }), { target: { value: 'Shadow Hunter' } });
    fireEvent.change(screen.getByRole('textbox', { name: /^Summary/ }), { target: { value: 'Stay hidden.' } });
    expect(publish).toBeDisabled();

    await fillLoadout();

    expect(publish).toBeEnabled();
  });

  it('publishes the build and opens it', async () => {
    renderPage({ 'POST /api/builds': ok({ slug: 'shadow-hunter' }, 201) });

    await screen.findByRole('heading', { name: 'Publish a build' });
    fireEvent.change(screen.getByRole('textbox', { name: /^Name/ }), { target: { value: ' Shadow Hunter ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Nuker' }));
    fireEvent.click(screen.getByRole('button', { name: 'Frontline' }));
    await fillLoadout();
    fireEvent.change(screen.getByRole('textbox', { name: /^Summary/ }), { target: { value: 'Stay\nhidden. ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Build shadow-hunter')).toBeInTheDocument();
    const [, options] = fetch.mock.calls.find(([url, request]) => url === '/api/builds' && request?.method === 'POST');
    expect(JSON.parse(options.body)).toEqual({
      name: 'Shadow Hunter',
      summary: 'Stay\nhidden.',
      tags: ['Frontline', 'Nuker'],
      crownSlug: 'shadowsmoke-crown',
      amuletSlug: 'stalking-amulet',
      firstWeaponSlug: 'talonflight-crossbow',
      secondWeaponSlug: 'ringblade',
      anchorSlug: 'last-wish',
      consumableSlug: 'health-potion',
    });
  });

  it('caps the summary at 3000 characters', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    expect(screen.getByRole('textbox', { name: /^Summary/ })).toHaveAttribute('maxlength', '3000');
    expect(screen.getByText('0/3000')).toBeInTheDocument();
  });

  it('previews the summary as Markdown', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    fireEvent.change(screen.getByRole('textbox', { name: /^Summary/ }), { target: { value: '**Stay** hidden.' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));

    expect(screen.getByText('Stay').tagName).toBe('STRONG');
  });

  it('embeds an item in the summary', async () => {
    renderPage({ 'GET /api/users/me': ok(creator) });

    await screen.findByRole('heading', { name: 'Publish a build' });
    await chooseItem('Item', 'Ringblade');

    expect(screen.getByRole('textbox', { name: /^Summary/ })).toHaveValue('@item:ringblade');
  });

  describe('what a regular user can\'t use', () => {
    const elsewhere = '[Arkheron](https://www.arkheron.com)';

    async function fillBuild(summary) {
      await screen.findByRole('heading', { name: 'Publish a build' });
      fireEvent.change(screen.getByRole('textbox', { name: /^Name/ }), { target: { value: 'Shadow Hunter' } });
      await fillLoadout();
      fireEvent.change(screen.getByRole('textbox', { name: /^Summary/ }), { target: { value: summary } });
    }

    it('keeps images and links to other sites out of the editor, but offers embeds', async () => {
      renderPage();

      await screen.findByRole('heading', { name: 'Publish a build' });
      expect(screen.getByRole('heading', { name: 'Embed content' })).toBeInTheDocument();
      expect(screen.queryByText(/^Link to another site/)).not.toBeInTheDocument();
      expect(screen.queryByText(/^Image, from a web address/)).not.toBeInTheDocument();
      expect(screen.getByText('Link to a page on this site')).toBeInTheDocument();
    });

    it.each(['Creator', 'Admin'])('offers them to a user with the role %s', async (role) => {
      renderPage({ 'GET /api/users/me': ok({ ...user, role }) });

      await screen.findByRole('heading', { name: 'Publish a build' });
      expect(screen.getByRole('heading', { name: 'Embed content' })).toBeInTheDocument();
      expect(screen.getByText(/^Link to another site/)).toBeInTheDocument();
      expect(screen.getByText(/^Image, from a web address/)).toBeInTheDocument();
    });

    it('says what to remove, and sends nothing', async () => {
      renderPage();
      await fillBuild(elsewhere);

      const summary = screen.getByRole('textbox', { name: /^Summary/ });
      expect(summary).toBeInvalid();
      expect(screen.getByText(/Only creators and admins can use/)).toHaveTextContent(elsewhere);

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(summary).toHaveFocus();
      expect(fetch.mock.calls.filter(([, request]) => request?.method === 'POST')).toHaveLength(0);
    });

    it('lets a creator publish them', async () => {
      renderPage({
        'GET /api/users/me': ok(creator),
        'POST /api/builds': ok({ slug: 'shadow-hunter' }, 201),
      });
      await fillBuild(elsewhere);

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(await screen.findByText('Build shadow-hunter')).toBeInTheDocument();
    });
  });

  it('asks before discarding a changed summary', async () => {
    renderPage();

    await screen.findByRole('heading', { name: 'Publish a build' });
    fireEvent.change(screen.getByRole('textbox', { name: /^Summary/ }), { target: { value: 'Stay hidden.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByRole('dialog', { name: 'Discard changes?' })).toBeInTheDocument();
  });
});
