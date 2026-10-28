import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { formatDate, toIsoDate } from '../../utilities/content/date';
import { GuidePage } from './GuidePage';

const ravah101 = {
  id: 7,
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  authorId: 7,
  author: 'Ravah',
  eternal: { slug: 'ravah', name: 'Ravah' },
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
  body: '## Opening\n\nUse **The Parliament** first.\n\n[Next guide](/guides/8)',
  canEdit: false,
};

const fence = '```';

const eternals = [
  { slug: 'ravah', name: 'Ravah', title: 'The Fading Huntress', isActive: true },
  { slug: 'vaton', name: 'Vaton', title: 'The Iron Will', isActive: true },
];

const creator = { id: 1, username: 'Ravah', avatarUrl: null, role: 'Creator' };

// Answers each guide from `guides`, by Id, and /api/users/me with `me`, which is signed out
// unless given.
function renderPage({ guides = { 7: ok(ravah101) }, me, api = {}, path = '/guides/7' } = {}) {
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => {
    const route = api[`${options.method ?? 'GET'} ${url}`];
    if (route) {
      return route();
    }
    else if (url === '/api/system/gamedata') {
      return Promise.resolve(Response.json({ eternals, items: [] }));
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
                <Route path="guides/:id" element={<GuidePage />} />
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

  it('shows the guide\'s date, author, reading time, title, summary, eternal and body', async () => {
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

  it('links the guide\'s eternal to its page', async () => {
    renderPage();

    const links = await screen.findAllByRole('link', { name: 'Ravah' });
    expect(links.map((link) => link.getAttribute('href'))).toContain('/eternals/ravah');
  });

  it('labels a guide that isn\'t about one eternal General', async () => {
    renderPage({ guides: { 7: ok({ ...ravah101, eternal: null }) } });

    expect(await screen.findByText('General')).toBeInTheDocument();
  });

  it('says when the guide was last edited', async () => {
    renderPage({ guides: { 7: ok({ ...ravah101, updatedAt: '2026-10-05T09:00:00Z' }) } });

    const updated = await screen.findByText(formatDate('2026-10-05T09:00:00Z'));
    expect(updated.parentElement).toHaveTextContent(`Updated ${formatDate('2026-10-05T09:00:00Z')}`);
  });

  it('links back to all the guides', async () => {
    renderPage();

    fireEvent.click(await screen.findByRole('link', { name: 'All guides' }));

    expect(await screen.findByText('All guides', { selector: 'p' })).toBeInTheDocument();
  });

  it('shows a skeleton while the guide loads', () => {
    renderPage({ guides: { 7: () => new Promise(() => {}) } });

    expect(screen.getByRole('progressbar', { name: 'Loading guide' })).toBeInTheDocument();
  });

  it('loads the next guide when a link leads to it', async () => {
    renderPage({ guides: { 7: ok(ravah101), 8: ok({ ...ravah101, id: 8, title: 'Ravah 201' }) } });

    fireEvent.click(await screen.findByRole('link', { name: 'Next guide' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 201' })).toBeInTheDocument();
  });

  it('says a guide that doesn\'t exist is missing, without an error', async () => {
    renderPage({ guides: {} });

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says so in a toast when the guide can\'t be loaded', async () => {
    renderPage({ guides: { 7: () => Promise.resolve(new Response(null, { status: 500 })) } });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
  });

  it('offers Edit to someone who can edit the guide, which opens the editor in place', async () => {
    renderPage({ guides: { 7: ok({ ...ravah101, canEdit: true }) }, me: creator });

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));

    expect(await screen.findByRole('heading', { name: 'Edit your guide' })).toBeInTheDocument();
    expect(field('Title')).toHaveValue('Ravah 101');
    expect(field('Summary')).toHaveValue('Getting started with Ravah.');
    expect(field('Body')).toHaveValue(ravah101.body);
    expect(screen.getByRole('combobox', { name: /Topic/ })).toHaveTextContent('Ravah');
  });

  it('deletes the guide after confirming, and returns to all the guides', async () => {
    renderPage({ guides: { 7: ok({ ...ravah101, canEdit: true }) }, me: creator });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('All guides', { selector: 'p' })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/guides/7', expect.objectContaining({ method: 'DELETE' }));
  });

  it.each([
    ['someone who can\'t edit the guide', { canEdit: false }, creator],
    // canEdit came from a signed-in request, and they've since signed out.
    ['someone who has signed out', { canEdit: true }, undefined],
  ])('offers no Edit to %s', async (label, permission, me) => {
    renderPage({ guides: { 7: ok({ ...ravah101, ...permission }) }, me });

    await screen.findByRole('heading', { level: 1, name: 'Ravah 101' });
    await settle();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  describe('editing', () => {
    const editable = { 7: ok({ ...ravah101, canEdit: true }) };

    it('opens the editor from ?edit', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/7?edit=true' });

      expect(await screen.findByRole('heading', { name: 'Edit your guide' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });

    it('shows the guide, not the editor, to someone who can\'t edit it', async () => {
      renderPage({ guides: { 7: ok(ravah101) }, me: creator, path: '/guides/7?edit=true' });

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Edit your guide' })).not.toBeInTheDocument();
    });

    it('saves the changes and shows the saved guide without loading it again', async () => {
      renderPage({
        guides: editable,
        me: creator,
        path: '/guides/7?edit=true',
        api: { 'PUT /api/guides/7': ok({ ...ravah101, title: 'Ravah 201', canEdit: true }) },
      });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      fill('Title', 'Ravah 201');
      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 201' })).toBeInTheDocument();
      expect(sentBody('PUT', '/api/guides/7')).toEqual({
        title: 'Ravah 201',
        summary: 'Getting started with Ravah.',
        body: ravah101.body,
        eternalSlug: 'ravah',
      });
      const loads = fetch.mock.calls.filter(([url, options]) => url === '/api/guides/7' && !options?.method);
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
        guides: { 7: ok({ ...ravah101, body, canEdit: true }) },
        me: creator,
        path: '/guides/7?edit=true',
        api: { 'PUT /api/guides/7': ok(ravah101) },
      });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      await screen.findByRole('heading', { level: 1, name: 'Ravah 101' });
      expect(sentBody('PUT', '/api/guides/7').body).toBe(body);
    });

    it('keeps the editor and says why when the API refuses the changes', async () => {
      renderPage({
        guides: editable,
        me: creator,
        path: '/guides/7?edit=true',
        api: { 'PUT /api/guides/7': ok({ detail: 'Only creators can write guides.' }, 403) },
      });
      await screen.findByRole('heading', { name: 'Edit your guide' });
      fill('Title', 'Ravah 201');

      fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Only creators can write guides.');
      expect(field('Title')).toHaveValue('Ravah 201');
    });

    it('leaves the editor on Cancel when nothing changed', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/7?edit=true' });
      await screen.findByRole('heading', { name: 'Edit your guide' });

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
    });

    it('asks before cancelling changes, then discards them', async () => {
      renderPage({ guides: editable, me: creator, path: '/guides/7?edit=true' });
      await screen.findByRole('heading', { name: 'Edit your guide' });
      fill('Title', 'Ravah 201');

      fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Discard' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Ravah 101' })).toBeInTheDocument();
    });

    it('can edit a guide whose author has no username, as an admin', async () => {
      renderPage({
        guides: editable,
        me: { ...creator, role: 'Admin', username: null },
        path: '/guides/7?edit=true',
      });

      const form = await screen.findByRole('region', { name: 'Edit your guide' });
      expect(within(form).getByRole('button', { name: 'Save changes' })).toBeEnabled();
    });
  });
});
