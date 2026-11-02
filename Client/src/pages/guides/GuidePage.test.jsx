import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { GuidePage } from './GuidePage';
import { getSectionTitles, getSubcategories } from './templates/guideTemplates';

const ravah101 = {
  id: 7,
  slug: 'ravah-101',
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  authorId: 7,
  author: 'Ravah',
  category: 'Community',
  isPublished: true,
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
  body: '## Opening\n\nUse **The Parliament** first.\n\n[Next guide](/guides/ravah-201)',
  canEdit: false,
  canDelete: false,
};

const sectionTitle = getSectionTitles(getSubcategories('Community')[0])[0];
const templated = {
  ...ravah101,
  template: getSubcategories('Community')[0].value,
  body: `## ${sectionTitle}\n\nStay near the shards.`,
  canEdit: true,
};

const draft = { ...templated, id: 7, isPublished: false, canDelete: true };

const fence = '```';

const eternals = [
  { slug: 'ravah', name: 'Ravah', title: 'The Fading Huntress', isActive: true },
  { slug: 'vaton', name: 'Vaton', title: 'The Iron Will', isActive: true },
];

const creator = { id: 1, username: 'Ravah', avatarUrl: null, role: 'Creator' };

// Answers each guide from `guides`, by Id, and /api/users/me with `me`, which is signed out
// unless given.
function renderPage({ guides = { 'ravah-101': ok(ravah101) }, me, api = {}, path = '/guides/ravah-101' } = {}) {
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => {
    const route = api[`${options.method ?? 'GET'} ${url}`];
    if (route) {
      return route();
    }
    else if (url === '/api/system/gamedata') {
      return Promise.resolve(Response.json({ eternals, items: [] }));
    }
    else if (url === '/api/mechanics') {
      return Promise.resolve(Response.json([]));
    }
    else if (url === '/api/users/me') {
      return Promise.resolve(me ? Response.json(me) : new Response(null, { status: 401 }));
    }
    else if (url.startsWith('/api/comments/')) {
      return Promise.resolve(Response.json({ items: [], total: 0, count: 0 }));
    }
    else if (url.startsWith('/api/ratings/')) {
      return Promise.resolve(Response.json({
        average: null,
        count: 0,
        mine: null,
        canRate: false,
      }));
    }
    else {
      return guides[url.split('/').at(-1)]?.() ?? Promise.resolve(new Response(null, { status: 404 }));
    }
  }));
  render(
    <ThemeProvider>
      <ToastProvider>
        <AppProvider>
          <CurrentUserProvider>
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="guides" element={<p>All guides</p>} />
                <Route path="profile" element={<p>My profile</p>} />
                <Route path="guides/:slug" element={<GuidePage />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function ok(data, status = 200) {
  return () => Promise.resolve(Response.json(data, { status }));
}

function noContent() {
  return Promise.resolve(new Response(null, { status: 204 }));
}

function field(name) {
  return screen.getByRole('textbox', { name: new RegExp(`^${name}`) });
}

function fill(name, value) {
  fireEvent.change(field(name), { target: { value } });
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

describe('GuidePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the guide\'s date, author, reading time, title, summary and body', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
    const date = screen.getByText(formatDate(ravah101.publishedAt));
    expect(date.tagName).toBe('TIME');
    expect(date).toHaveAttribute('datetime', toIsoDate(ravah101.publishedAt));
    expect(screen.getByText(/4 min read/)).toHaveTextContent('Ravah - 4 min read');
    expect(screen.getAllByRole('link', { name: 'Ravah' }).map((link) => link.getAttribute('href'))).toContain('/users/7');
    expect(screen.getByText('Getting started with Ravah.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Opening' })).toBeInTheDocument();
    expect(screen.getByText('The Parliament').tagName).toBe('STRONG');
  });

  it('leaves the guide\'s category off the page', async () => {
    renderPage({ guides: { 'ravah-101': ok({ ...ravah101, category: 'General' }) } });

    await screen.findByRole('heading', { level: 1, name: 'Ravah 101' });
    expect(screen.queryByText('General')).not.toBeInTheDocument();
  });

  it('says when the guide was last edited', async () => {
    renderPage({ guides: { 'ravah-101': ok({ ...ravah101, updatedAt: '2026-10-05T09:00:00Z' }) } });

    const updated = await screen.findByText(formatDate('2026-10-05T09:00:00Z'));
    expect(updated.parentElement).toHaveTextContent(`Updated ${formatDate('2026-10-05T09:00:00Z')}`);
  });

  it('leaves out the edited date when it is the day it was published', async () => {
    renderPage({ guides: { 'ravah-101': ok({ ...ravah101, updatedAt: '2026-10-01T10:00:00Z' }) } });

    await screen.findByRole('heading', { level: 1, name: 'Ravah 101' });
    expect(screen.queryByText(/Updated/)).not.toBeInTheDocument();
  });

  it('links back to all the guides', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('link', { name: 'All guides' }));

    expect(await screen.findByText('All guides', { selector: 'p' })).toBeInTheDocument();
  });

  it('shows a skeleton while the guide loads', () => {
    renderPage({ guides: { 'ravah-101': () => new Promise(() => {}) } });

    expect(screen.getByRole('progressbar', { name: 'Loading guide' })).toBeInTheDocument();
  });

  it('loads the next guide when a link leads to it', async () => {
    renderPage({ guides: { 'ravah-101': ok(ravah101), 'ravah-201': ok({ ...ravah101, id: 8, title: 'Ravah 201' }) } });

    fireEvent.click(await screen.findByRole('link', { name: 'Next guide' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 201' })).toBeInTheDocument();
  });

  it('says a guide that doesn\'t exist is missing, without an error', async () => {
    renderPage({ guides: {} });

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says so in a toast when the guide can\'t be loaded', async () => {
    renderPage({ guides: { 'ravah-101': () => Promise.resolve(new Response(null, { status: 400 })) } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('offers Edit to someone who can edit the guide, which opens the editor in place', async () => {
    renderPage({ guides: { 'ravah-101': ok({ ...ravah101, canEdit: true }) }, me: creator });

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    expect(await screen.findByRole('heading', { name: 'Edit your guide' })).toBeInTheDocument();
    expect(field('Title')).toHaveValue('Ravah 101');
    expect(field('Summary')).toHaveValue('Getting started with Ravah.');
    expect(field('Body')).toHaveValue(ravah101.body);
    expect(screen.queryByRole('combobox', { name: /Eternal/ })).not.toBeInTheDocument();
  });

  it('edits a guide written in a template in its sections', async () => {
    renderPage({ guides: { 'ravah-101': ok(templated) }, me: creator, path: '/guides/ravah-101?edit=true' });

    await screen.findByRole('heading', { name: 'Edit your guide' });
    expect(field(sectionTitle)).toHaveValue('Stay near the shards.');
    expect(screen.queryByRole('textbox', { name: /^Body/ })).not.toBeInTheDocument();
  });

  it('deletes the guide after confirming, and returns to all the guides', async () => {
    renderPage({
      guides: { 'ravah-101': ok({ ...ravah101, canEdit: true, canDelete: true }) },
      me: creator,
      api: { 'DELETE /api/guides/ravah-101': noContent },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('All guides', { selector: 'p' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/guides/ravah-101', expect.objectContaining({ method: 'DELETE' }));
  });

  it('offers an author who can\'t delete their guide only Edit', async () => {
    renderPage({ guides: { 'ravah-101': ok({ ...ravah101, canEdit: true }) }, me: creator });

    expect(await screen.findByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it.each([
    ['someone who can\'t edit the guide', { canEdit: false }, creator],
    // canEdit came from a signed-in request, and they've since signed out.
    ['someone who has signed out', { canEdit: true }, undefined],
  ])('offers no Edit to %s', async (label, permission, me) => {
    renderPage({ guides: { 'ravah-101': ok({ ...ravah101, ...permission }) }, me });

    await screen.findByRole('heading', { level: 1, name: 'Ravah 101' });
    await settle();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  describe('editing', () => {
    const editable = { 'ravah-101': ok({ ...ravah101, canEdit: true }) };

    it('opens the editor from ?edit', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/ravah-101?edit=true' });

      expect(await screen.findByRole('heading', { name: 'Edit your guide' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });

    it('shows the guide, not the editor, to someone who can\'t edit it', async () => {
      renderPage({ guides: { 'ravah-101': ok(ravah101) }, me: creator, path: '/guides/ravah-101?edit=true' });

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Edit your guide' })).not.toBeInTheDocument();
    });

    it('saves the changes and shows the saved guide without loading it again', async () => {
      renderPage({
        guides: editable,
        me: creator,
        path: '/guides/ravah-101?edit=true',
        api: { 'PUT /api/guides/ravah-101': ok({ ...ravah101, title: 'Ravah 201', canEdit: true }) },
      });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      fill('Title', 'Ravah 201');
      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 201' })).toBeInTheDocument();
      expect(sentBody('PUT', '/api/guides/ravah-101')).toEqual({
        title: 'Ravah 201',
        summary: 'Getting started with Ravah.',
        body: ravah101.body,
        thumbnail: '',
      });
      const loads = fetch.mock.calls.filter(([url, options]) => url === '/api/guides/ravah-101' && !options?.method);
      expect(loads).toHaveLength(1);
    });

    it('sends a body full of Markdown back exactly as it was', async () => {
      const body = [
        '# Heading',
        '',
        '| Item | Slot |',
        '| --- | --- |',
        '| Ringblade | Weapon |',
        '',
        fence,
        '  indented code',
        fence,
        '',
        '> quote',
        '',
        '1. one',
        '   - nested',
      ].join('\n');
      renderPage({
        guides: { 'ravah-101': ok({ ...ravah101, body, canEdit: true }) },
        me: creator,
        path: '/guides/ravah-101?edit=true',
        api: { 'PUT /api/guides/ravah-101': ok(ravah101) },
      });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      await screen.findByRole('heading', { level: 1, name: 'Ravah 101' });
      expect(sentBody('PUT', '/api/guides/ravah-101').body).toBe(body);
    });

    it('keeps the editor and says why when the API refuses the changes', async () => {
      renderPage({
        guides: editable,
        me: creator,
        path: '/guides/ravah-101?edit=true',
        api: { 'PUT /api/guides/ravah-101': ok({ detail: 'A title needs a letter or a number.' }, 400) },
      });
      await screen.findByRole('heading', { name: 'Edit your guide' });
      fill('Title', 'Ravah 201');

      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('A title needs a letter or a number.');
      expect(field('Title')).toHaveValue('Ravah 201');
    });

    it('leaves the editor on Cancel when nothing changed', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/ravah-101?edit=true' });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
    });

    it('asks before cancelling changes, then discards them', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/ravah-101?edit=true' });
      await screen.findByRole('heading', { name: 'Edit your guide' });
      fill('Title', 'Ravah 201');

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Discard' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
    });

    it('offers no way to save a published guide as a draft', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/ravah-101?edit=true' });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Save draft' })).not.toBeInTheDocument();
    });

    describe('as a regular user', () => {
      const regular = { ...creator, role: 'User' };
      const image = '![The map](/images/map.webp)';

      function renderEditor(guide) {
        renderPage({
          guides: { 'ravah-101': ok({ ...guide, canEdit: true }) },
          me: regular,
          path: '/guides/ravah-101?edit=true',
        });
      }

      it('says what to remove from a community guide that already holds it', async () => {
        renderEditor({ ...ravah101, body: image });

        expect(await screen.findByRole('textbox', { name: 'Body' })).toBeInvalid();
      });

      it('leaves a General guide whole, as only community guides are limited', async () => {
        const general = getSubcategories('General')[0];
        const [title] = getSectionTitles(general);
        renderEditor({
          ...ravah101,
          category: 'General',
          template: general.value,
          body: `## ${title}\n\n${image}`,
        });

        expect(await screen.findByRole('textbox', { name: new RegExp(`^${title}`) })).toBeValid();
        expect(screen.getByRole('heading', { name: 'Embed content' })).toBeInTheDocument();
      });
    });

    it('can edit a guide whose author has no username, as an admin', async () => {
      renderPage({
        guides: editable,
        me: { ...creator, role: 'Admin', username: null },
        path: '/guides/ravah-101?edit=true',
      });

      const form = await screen.findByRole('region', { name: 'Edit your guide' });
      expect(within(form).getByRole('button', { name: 'Save changes' })).toBeEnabled();
    });
  });

  describe('a draft', () => {
    const drafts = { 'ravah-101': ok(draft) };

    it('opens in the editor, with no page of its own, comments or ratings', async () => {
      renderPage({ guides: drafts, me: creator });

      expect(await screen.findByRole('heading', { name: 'Edit your draft' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Publish' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
      const reads = fetch.mock.calls.map(([url]) => url);
      expect(reads.some((url) => url.startsWith('/api/comments/') || url.startsWith('/api/ratings/'))).toBe(false);
    });

    it('isn\'t indexed', async () => {
      renderPage({ guides: drafts, me: creator });

      await screen.findByRole('heading', { name: 'Edit your draft' });
      expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    });

    it('stays in the editor once saved, and says so', async () => {
      renderPage({
        guides: drafts,
        me: creator,
        api: { 'PUT /api/guides/drafts/ravah-101': ok({ ...draft, title: 'Ravah 201' }) },
      });
      await screen.findByRole('heading', { name: 'Edit your draft' });

      fill('Title', 'Ravah 201');
      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Draft saved');
      expect(screen.getByRole('heading', { name: 'Edit your draft' })).toBeInTheDocument();
      expect(sentBody('PUT', '/api/guides/drafts/ravah-101')).toMatchObject({ title: 'Ravah 201' });
      await waitFor(() => expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled());
    });

    it('publishes, and shows the published guide', async () => {
      renderPage({
        guides: drafts,
        me: creator,
        api: { 'PUT /api/guides/ravah-101': ok({ ...templated, isPublished: true }) },
      });
      await screen.findByRole('heading', { name: 'Edit your draft' });

      await waitFor(() => expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled());
      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
      expect(fetch).toHaveBeenCalledWith('/api/guides/ravah-101', expect.objectContaining({ method: 'PUT' }));
    });

    it('won\'t publish until a required section is written, but can still be saved', async () => {
      const unfinished = {
        ...draft,
        category: 'General',
        template: 'beginners',
        body: '## Basic looting and item management\n\nPick things up.',
      };
      renderPage({
        guides: { 'ravah-101': ok(unfinished) },
        me: creator,
        api: { 'PUT /api/guides/drafts/ravah-101': ok(unfinished) },
      });
      await screen.findByRole('heading', { name: 'Edit your draft' });
      await waitFor(() => expect(field('Basic looting')).toHaveValue('Pick things up.'));

      fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

      expect(field('Core gameplay')).toHaveFocus();
      expect(fetch).not.toHaveBeenCalledWith('/api/guides/ravah-101', expect.objectContaining({ method: 'PUT' }));

      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Draft saved');
    });

    it('asks for nothing it already has, as a draft\'s category never changes', async () => {
      renderPage({ guides: { 'ravah-101': ok(draft) }, me: creator });
      await screen.findByRole('heading', { name: 'Edit your draft' });

      expect(screen.queryByRole('combobox', { name: /^(Category|Subcategory)/ })).not.toBeInTheDocument();
    });

    it('can be saved straight away, as it already has content', async () => {
      renderPage({ guides: { 'ravah-101': ok(draft) }, me: creator });

      await waitFor(() => expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled());
    });

    it('cancels back to the profile', async () => {
      renderPage({ guides: drafts, me: creator });

      fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

      expect(await screen.findByText('My profile')).toBeInTheDocument();
    });

    it('deletes after confirming, and returns to the profile', async () => {
      renderPage({ guides: drafts, me: creator, api: { 'DELETE /api/guides/ravah-101': noContent } });

      fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
      const dialog = await screen.findByRole('dialog', { name: 'Delete draft' });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));

      expect(await screen.findByText('My profile')).toBeInTheDocument();
      expect(fetch).toHaveBeenCalledWith('/api/guides/ravah-101', expect.objectContaining({ method: 'DELETE' }));
    });
  });
});
