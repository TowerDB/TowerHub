import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { NewGuidePage } from './NewGuidePage';
import { getSectionTitles, getSubcategories } from './templates/guideTemplates';

// The Community Eternal template's first section, which is all a guide there needs.
const sectionTitle = getSectionTitles(getSubcategories('Community')[0])[0];

const reader = { id: 1, username: 'Ravah', avatarUrl: null, role: 'User' };
const admin = { ...reader, role: 'Admin' };

const ravah101 = {
  id: 7,
  slug: 'ravah-101',
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  author: 'Ravah',
  category: 'Community',
  isPublished: true,
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
  body: '## Opening\n\nUse **The Parliament** first.',
  canEdit: true,
  canDelete: true,
};

function ok(data, status = 200) {
  return () => Promise.resolve(Response.json(data, { status }));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

function never() {
  return () => new Promise(() => {});
}

// Answers each request from `api`, keyed by method and path, and anything else with a 404.
function renderPage(api = {}) {
  const routes = {
    'GET /api/users/me': ok(reader),
    'GET /api/system/gamedata': ok({ eternals: [], items: [] }),
    'GET /api/mechanics': ok([]),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => (
    routes[`${options.method ?? 'GET'} ${url}`] ?? status(404)
  )(options)));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={['/guides/new']}>
              <Routes>
                <Route path="guides" element={<p>All guides</p>} />
                <Route path="profile" element={<p>My profile</p>} />
                <Route path="guides/new" element={<NewGuidePage />} />
                <Route path="guides/:slug" element={<SavedGuide />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function renderAsAdmin(api = {}) {
  renderPage({ 'GET /api/users/me': ok(admin), ...api });
}

function SavedGuide() {
  const { slug } = useParams();
  return <p>Guide {slug}</p>;
}

function field(name) {
  return screen.getByRole('textbox', { name: new RegExp(`^${name}`) });
}

function fill(name, value) {
  fireEvent.change(field(name), { target: { value } });
}

function picker(label) {
  return screen.findByRole('combobox', { name: new RegExp(`^${label}`) });
}

async function optionsOf(label) {
  fireEvent.mouseDown(await picker(label));
  await screen.findByRole('listbox');
  const options = screen.getAllByRole('option').map((option) => option.textContent);
  fireEvent.keyDown(await picker(label), { key: 'Escape' });

  return options;
}

// A subcategory's description follows its label.
async function choose(label, option) {
  fireEvent.mouseDown(await picker(label));
  fireEvent.click(await screen.findByRole('option', { name: new RegExp(`^${option}`) }));
}

function subcategoryOptions(category) {
  return getSubcategories(category).map(({ label, description }) => `${label}${description}`);
}

async function renderFreeform(api) {
  renderPage(api);
  await choose('Subcategory', 'General');
  await screen.findByRole('textbox', { name: /^Body/ });
}

async function renderCommunityEternal(api) {
  renderPage(api);
  await choose('Subcategory', 'Eternal');
}

async function renderBeginners(api) {
  renderAsAdmin(api);
  await choose('Category', 'General');
  await choose('Subcategory', 'Beginner\'s Guide to Arkheron');
}

// A section can share its label with the guide's own summary, which comes first.
function fillSection(value) {
  fireEvent.change(field(sectionTitle), { target: { value } });
}

function fillArticleSummary(value) {
  const [summary] = screen.getAllByRole('textbox', { name: /^Summary/ });
  fireEvent.change(summary, { target: { value } });
}

function sentBody(method, url) {
  const [, options] = fetch.mock.calls.find(([calledUrl, calledOptions]) => (
    calledUrl === url && calledOptions?.method === method
  ));
  return JSON.parse(options.body);
}

function saves() {
  return fetch.mock.calls.filter(([, options]) => options?.method === 'POST');
}

describe('NewGuidePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['a visitor who isn\'t signed in', { 'GET /api/users/me': status(401) }],
    ['a user with no username', { 'GET /api/users/me': ok({ ...reader, username: null }) }],
    ['a banned user', { 'GET /api/users/me': ok({ ...reader, isBanned: true }) }],
  ])('shows %s the not found page', async (label, api) => {
    renderPage(api);

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^Title/ })).not.toBeInTheDocument();
  });

  it('shows a skeleton until it knows who\'s signed in', () => {
    renderPage({ 'GET /api/users/me': never() });

    expect(screen.getByRole('progressbar', { name: 'Loading the editor' })).toBeInTheDocument();
  });

  describe('choosing what to write', () => {
    it('opens on only the header until a kind is chosen', async () => {
      renderPage();

      expect(await screen.findByRole('heading', { name: 'Write a guide' })).toBeInTheDocument();
      expect(field('Title')).toHaveValue('');
      expect(field('Summary')).toHaveValue('');
      expect(screen.queryByRole('textbox', { name: /^Body/ })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Preview' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Save draft' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Embed content' })).not.toBeInTheDocument();
    });

    it('shows the rest once a kind is chosen', async () => {
      await renderFreeform();

      expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    });

    it('goes back to only the header when a new category has no subcategory yet', async () => {
      renderAsAdmin();
      await choose('Category', 'Community');
      await choose('Subcategory', 'General');
      await screen.findByRole('textbox', { name: /^Body/ });

      await choose('Category', 'General');

      await waitFor(() => expect(screen.queryByRole('textbox', { name: /^Body/ })).not.toBeInTheDocument());
      expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
    });

    it('hard-codes Community for anyone but an admin, so they only choose its subcategory', async () => {
      renderPage();

      expect(await optionsOf('Subcategory')).toEqual(subcategoryOptions('Community'));
      expect(screen.queryByRole('combobox', { name: /^Category/ })).not.toBeInTheDocument();
    });

    it('offers an admin every category, with no subcategory until one is chosen', async () => {
      renderAsAdmin();

      expect(await optionsOf('Category')).toEqual(['General', 'Eternal', 'Community']);
      expect(screen.queryByRole('combobox', { name: /^Subcategory/ })).not.toBeInTheDocument();
    });

    it('offers the subcategories of the category chosen', async () => {
      renderAsAdmin();

      await choose('Category', 'General');

      expect(await optionsOf('Subcategory')).toEqual(subcategoryOptions('General'));
    });

    it('needs no subcategory for a category with just one template', async () => {
      renderAsAdmin();

      await choose('Category', 'Eternal');

      expect(await screen.findByRole('textbox', { name: /^Overview and playstyle/ })).toBeInTheDocument();
      expect(screen.queryByRole('combobox', { name: /^Subcategory/ })).not.toBeInTheDocument();
    });

    it('says what each subcategory is for where it\'s offered', async () => {
      renderPage();

      fireEvent.mouseDown(await picker('Subcategory'));

      expect(await screen.findByText('Your guide to one eternal.')).toBeInTheDocument();
    });

    it('writes a template\'s body in its sections, not in one field', async () => {
      await renderCommunityEternal();

      expect(screen.queryByRole('textbox', { name: /^Body/ })).not.toBeInTheDocument();
      expect(field(sectionTitle)).toBeInTheDocument();
    });

    it('never asks for an eternal, even for a guide to one', async () => {
      await renderCommunityEternal();

      expect(screen.queryByRole('combobox', { name: /^Eternal/ })).not.toBeInTheDocument();
    });

    it('wipes the body when the subcategory changes, and leaves the header', async () => {
      await renderCommunityEternal();
      fill('Title', 'Ranked basics');
      fillArticleSummary('What to know first.');
      fillSection('Stay near the shards.');

      await choose('Subcategory', 'General');
      expect(await screen.findByRole('textbox', { name: /^Body/ })).toHaveValue('');
      await choose('Subcategory', 'Eternal');

      expect(field(sectionTitle)).toHaveValue('');
      expect(field('Summary')).toHaveValue('What to know first.');
      expect(field('Title')).toHaveValue('Ranked basics');
    });

    it('wipes the body when the category changes too', async () => {
      renderAsAdmin();
      await choose('Category', 'Eternal');
      fill('Rotation', 'Time cooldowns.');

      await choose('Category', 'General');
      await choose('Category', 'Eternal');

      expect(field('Rotation')).toHaveValue('');
    });

    it('keeps the body when the same subcategory is chosen again', async () => {
      await renderCommunityEternal();
      fillSection('Stay near the shards.');

      await choose('Subcategory', 'Eternal');

      expect(field(sectionTitle)).toHaveValue('Stay near the shards.');
    });

    it('sends only what\'s in the template chosen last', async () => {
      await renderCommunityEternal({ 'POST /api/guides': ok(ravah101, 201) });
      fillSection('Stay near the shards.');
      await choose('Subcategory', 'General');

      fill('Title', 'Ranked basics');
      fillArticleSummary('What to know first.');
      fill('Body', 'Play safe.');
      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      await screen.findByText('Guide ravah-101');
      expect(sentBody('POST', '/api/guides').body).toBe('Play safe.');
    });
  });

  describe('saving too soon', () => {
    it('leaves Publish clickable with nothing written', async () => {
      await renderFreeform();

      expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
    });

    it('disables Save draft until something is written', async () => {
      await renderFreeform();
      const saveDraft = screen.getByRole('button', { name: 'Save draft' });

      expect(saveDraft).toBeDisabled();
      fill('Title', '   ');
      expect(saveDraft).toBeDisabled();
    });

    it.each(['Title', 'Summary', 'Body'])('enables Save draft with only the %s written', async (name) => {
      await renderFreeform();

      fill(name, 'Play safe.');

      expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    });

    it('disables Save draft again when wiping the body leaves nothing written', async () => {
      await renderCommunityEternal();
      fillSection('Stay near the shards.');
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();

      await choose('Subcategory', 'General');

      await waitFor(() => expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled());
    });

    it('forgets what a refused save found missing when the template changes', async () => {
      await renderFreeform();
      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
      expect(field('Title')).toBeInvalid();

      await choose('Subcategory', 'Eternal');

      expect(field('Title')).toHaveAttribute('aria-invalid', 'false');
    });

    it('won\'t save a draft with no title, and marks it', async () => {
      await renderFreeform();
      fill('Body', 'Play safe.');

      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

      expect(field('Title')).toHaveFocus();
      expect(saves()).toHaveLength(0);
    });

    it('shows nothing as missing before a save is tried', async () => {
      await renderFreeform();

      expect(screen.queryByText(/This is required/)).not.toBeInTheDocument();
    });

    it('shows everything that\'s missing, focuses the first, and sends nothing', async () => {
      await renderFreeform();

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(field('Title')).toBeInvalid();
      expect(field('Summary')).toBeInvalid();
      expect(field('Body')).toBeInvalid();
      expect(field('Title')).toHaveFocus();
      expect(saves()).toHaveLength(0);
    });

    it('focuses the next thing missing once the first is written', async () => {
      await renderBeginners();
      fill('Title', 'Beginner\'s Guide to Arkheron');
      fill('Summary', 'An introduction.');

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(field('Core gameplay')).toHaveFocus();
    });

    it('clears what\'s missing as it\'s written', async () => {
      await renderFreeform();

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
      expect(field('Title')).toBeInvalid();
      fill('Title', 'Ranked basics');

      expect(field('Title')).toBeValid();
      expect(field('Summary')).toBeInvalid();
    });

    it('goes back to the Preview box to show what\'s missing', async () => {
      await renderFreeform();
      fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(screen.getByRole('button', { name: 'Preview' })).toBeInTheDocument();
      expect(field('Title')).toHaveFocus();
    });

    it('treats a field of only spaces as empty', async () => {
      await renderFreeform();

      fill('Title', '   ');
      fill('Summary', 'Getting started.');
      fill('Body', 'Play safe.');
      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(field('Title')).toBeInvalid();
      expect(saves()).toHaveLength(0);
    });
  });

  describe('what a regular user can\'t use', () => {
    const elsewhere = '[Arkheron](https://www.arkheron.com)';

    function expectAllOffered() {
      expect(screen.getByRole('heading', { name: 'Embed content' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Off-site link' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Image' })).toBeInTheDocument();
    }

    it('keeps images and links to other sites out of the editor, but offers embeds', async () => {
      await renderFreeform();

      expect(screen.getByRole('heading', { name: 'Embed content' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Off-site link' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Image' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'TowerHub link' })).toBeInTheDocument();
    });

    it('offers them to a creator', async () => {
      await renderFreeform({ 'GET /api/users/me': ok({ ...reader, role: 'Creator' }) });

      expectAllOffered();
    });

    it('offers them to an admin', async () => {
      renderAsAdmin();
      await choose('Category', 'Community');
      await choose('Subcategory', 'General');
      await screen.findByRole('textbox', { name: /^Body/ });

      expectAllOffered();
    });

    it('says what to remove as it\'s written, and sends nothing', async () => {
      await renderFreeform();
      fill('Title', 'Ranked basics');
      fill('Summary', 'What to know first.');

      fill('Body', elsewhere);
      expect(field('Body')).toBeInvalid();
      expect(screen.getByText(/Only creators and admins can use/)).toHaveTextContent(elsewhere);

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

      expect(field('Body')).toHaveFocus();
      expect(saves()).toHaveLength(0);
    });

    it('checks every section of a template', async () => {
      await renderCommunityEternal();

      fillSection('See https://www.arkheron.com first.');

      expect(field(sectionTitle)).toBeInvalid();
    });

    it.each([
      ['https://www.arkheron.com', 'https://www.arkheron.com/'],
      ['www.arkheron.com', 'https://www.arkheron.com/'],
      ['arkheron.com', 'https://arkheron.com/'],
    ])('still previews a link to %s, as only saving is refused', async (address, href) => {
      await renderFreeform();
      fill('Body', `[Arkheron](${address})`);

      expect(field('Body')).toBeInvalid();
      fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

      expect(screen.getByRole('link', { name: 'Arkheron' })).toHaveAttribute('href', href);
    });

    it('lets a creator publish them', async () => {
      await renderFreeform({
        'GET /api/users/me': ok({ ...reader, role: 'Creator' }),
        'POST /api/guides': ok(ravah101, 201),
      });
      fill('Title', 'Ranked basics');
      fill('Summary', 'What to know first.');
      fill('Body', elsewhere);

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      await screen.findByText('Guide ravah-101');
      expect(sentBody('POST', '/api/guides').body).toBe(elsewhere);
    });
  });

  it('hints in the placeholder, leaving only the count under an input', async () => {
    await renderFreeform();

    expect(field('Summary')).toHaveAttribute('placeholder', 'Shown on the guide\'s card and under its title.');
    expect(field('Body')).toHaveAttribute('placeholder', expect.stringMatching(/^Supports Markdown\./));
    expect(await picker('Subcategory')).toHaveAttribute('placeholder', 'Sets the sections you\'ll write');
    expect(screen.getByText('0/60')).toBeInTheDocument();
    expect(screen.getByText('0/300')).toBeInTheDocument();
    expect(screen.getByText('0/3000')).toBeInTheDocument();
  });

  it('caps the title, summary and body', async () => {
    await renderFreeform();

    expect(field('Title')).toHaveAttribute('maxlength', '60');
    expect(field('Summary')).toHaveAttribute('maxlength', '300');
    expect(field('Body')).toHaveAttribute('maxlength', '3000');
  });

  it('says when there\'s nothing to preview yet', async () => {
    await renderFreeform();

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));

    expect(screen.getByText('Nothing to preview yet.')).toBeInTheDocument();
  });

  it('previews the body as the guide will show it, and keeps it on going back', async () => {
    await renderFreeform();
    fill('Body', '## Opening\n\nUse **The Parliament**.');

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('heading', { level: 3, name: 'Opening' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previewing' }));

    expect(field('Body')).toHaveValue('## Opening\n\nUse **The Parliament**.');
  });

  it('previews a template\'s sections under their headings, and keeps them on going back', async () => {
    await renderCommunityEternal();
    fillSection('Stay near the **shards**.  ');

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('heading', { level: 3, name: sectionTitle })).toBeInTheDocument();
    expect(screen.getByText('shards').tagName).toBe('STRONG');
    fireEvent.click(screen.getByRole('button', { name: 'Previewing' }));

    expect(field(sectionTitle)).toHaveValue('Stay near the **shards**.  ');
  });

  it('warns about links and images that will show as plain text', async () => {
    await renderFreeform();

    const body = '[Fine](/eternals) [Bad](javascript:void) ![Shot](https://example.com/shot.png) '
      + '![Mail](mailto:hi@example.com)';
    fill('Body', body);

    expect(screen.getByText(/can't be used, and will show as plain text/))
      .toHaveTextContent('javascript:void, mailto:hi@example.com');
  });

  it('publishes what was written, trimmed, in its category, and lands on the new guide', async () => {
    await renderCommunityEternal({ 'POST /api/guides': ok(ravah101, 201) });

    fill('Title', '  Vaton 101 ');
    fillArticleSummary(' Getting started. ');
    fillSection('\nPlay safe.\n\n');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Guide ravah-101')).toBeInTheDocument();
    expect(sentBody('POST', '/api/guides')).toEqual({
      title: 'Vaton 101',
      summary: 'Getting started.',
      body: `## ${sectionTitle}\n\nPlay safe.`,
      thumbnail: '',
      category: 'Community',
      template: 'community-eternal',
    });
  });

  it('publishes a freeform guide as written', async () => {
    await renderFreeform({ 'POST /api/guides': ok(ravah101, 201) });

    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    await screen.findByText('Guide ravah-101');
    expect(sentBody('POST', '/api/guides')).toMatchObject({
      body: 'Play safe.',
      category: 'Community',
      template: 'community-general',
    });
  });

  it('publishes with the thumbnail chosen last', async () => {
    await renderFreeform({ 'POST /api/guides': ok(ravah101, 201) });

    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');
    await choose('Thumbnail', 'Dahla');
    await choose('Thumbnail', 'Floor 2');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    await screen.findByText('Guide ravah-101');
    expect(sentBody('POST', '/api/guides')).toMatchObject({ thumbnail: 'map/floor-2' });
  });

  it('shows a larger image in a tooltip when hovering a thumbnail option', async () => {
    await renderFreeform();

    fireEvent.mouseDown(await picker('Thumbnail'));
    fireEvent.mouseOver(await screen.findByRole('option', { name: /^Floor 2/ }));

    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip.querySelector('img')).toBeInTheDocument();
  });

  it('needs every required section to publish an admin\'s General guide, in that category', async () => {
    await renderBeginners({ 'POST /api/guides': ok(ravah101, 201) });
    const publish = screen.getByRole('button', { name: 'Publish' });

    fill('Title', 'Beginner\'s Guide to Arkheron');
    fill('Summary', 'An introduction.');
    fill('Core gameplay', 'Reach the top.');
    fireEvent.click(publish);
    expect(field('Basic controls')).toHaveFocus();
    expect(saves()).toHaveLength(0);

    fill('Basic controls', 'Move and attack.');
    fill('Understanding Echoes', 'Echoes matter.');
    fill('How Relics', 'Relics matter.');
    fill('Basic looting', 'Pick things up.');
    fill('Essential tips', 'Play safe.');
    fireEvent.click(publish);

    await screen.findByText('Guide ravah-101');
    const sent = sentBody('POST', '/api/guides');
    expect(sent.category).toBe('General');
    expect(sent.template).toBe('beginners');
    expect(sent.body).toMatch(/^## Core gameplay and match objectives\n\nReach the top\./);
  });

  it('can start an admin\'s Eternal guide', async () => {
    renderAsAdmin({ 'POST /api/guides/drafts': ok({ ...ravah101, isPublished: false }, 201) });
    await choose('Category', 'Eternal');

    fill('Title', 'Ravah');
    fill('Rotation', 'Time cooldowns.');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    await screen.findByText('My profile');
    expect(sentBody('POST', '/api/guides/drafts').category).toBe('Eternal');
  });

  it('can save a template as a draft with required sections still missing', async () => {
    await renderBeginners({
      'POST /api/guides/drafts': ok({ ...ravah101, isPublished: false }, 201),
    });

    fill('Title', 'Beginner\'s Guide to Arkheron');
    fill('Basic looting', 'Pick things up.');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('My profile')).toBeInTheDocument();
    expect(sentBody('POST', '/api/guides/drafts').body).toBe('## Basic looting and item management\n\nPick things up.');
  });

  it('won\'t save a draft with nothing in its body, and marks where to start', async () => {
    await renderBeginners();
    fill('Title', 'Beginner\'s Guide to Arkheron');

    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(field('Core gameplay')).toHaveFocus();
    expect(saves()).toHaveLength(0);
  });

  it('can save a draft with no summary, and moves to the profile once saved', async () => {
    await renderFreeform({ 'POST /api/guides/drafts': ok({ ...ravah101, isPublished: false }, 201) });

    fill('Title', ' Ranked basics ');
    fill('Body', 'Play safe.');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('My profile')).toBeInTheDocument();
    expect(sentBody('POST', '/api/guides/drafts')).toEqual({
      title: 'Ranked basics',
      summary: '',
      body: 'Play safe.',
      thumbnail: '',
      category: 'Community',
      template: 'community-general',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Draft saved');
  });

  it('keeps what was written when a draft can\'t be saved', async () => {
    await renderFreeform({ 'POST /api/guides/drafts': status(400) });
    fill('Title', 'Ranked basics');
    fill('Body', 'Play safe.');

    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(field('Title')).toHaveValue('Ranked basics');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled());
  });

  it('can\'t be published twice while it\'s publishing', async () => {
    await renderFreeform({ 'POST /api/guides': never() });
    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled());
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();
  });

  it('keeps what was written and says why when the API refuses it', async () => {
    await renderFreeform({
      'POST /api/guides': ok({ detail: 'A title needs a letter or a number.' }, 400),
    });
    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A title needs a letter or a number.');
    expect(field('Title')).toHaveValue('Ranked basics');
    expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
  });

  it('cancels back to all the guides without asking when nothing was written', async () => {
    await renderCommunityEternal();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('All guides')).toBeInTheDocument();
  });

  it('asks before cancelling written changes, and can keep writing', async () => {
    await renderFreeform();
    fill('Title', 'Ranked basics');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('All guides')).not.toBeInTheDocument();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(field('Title')).toHaveValue('Ranked basics');
  });

  it('has nothing to ask about once a change of subcategory has wiped the body', async () => {
    await renderCommunityEternal();
    fillSection('Stay near the shards.');
    await choose('Subcategory', 'General');

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('All guides')).toBeInTheDocument();
  });

  it('discards written changes once confirmed', async () => {
    await renderFreeform();
    fill('Title', 'Ranked basics');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Discard' }));

    expect(await screen.findByText('All guides')).toBeInTheDocument();
  });
});
