import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../components/providers/AppProvider';
import { CurrentUserProvider } from '../../components/providers/CurrentUserProvider';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { ToastProvider } from '../../components/providers/ToastProvider';
import { NewGuidePage } from './NewGuidePage';

const creator = { id: 1, username: 'Ravah', avatarUrl: null, role: 'Creator' };

const eternals = [
  { slug: 'ravah', name: 'Ravah', title: 'The Fading Huntress', isActive: true },
  { slug: 'vaton', name: 'Vaton', title: 'The Iron Will', isActive: true },
];

const ravah101 = {
  id: 7,
  title: 'Ravah 101',
  summary: 'Getting started with Ravah.',
  author: 'Ravah',
  eternal: { slug: 'ravah', name: 'Ravah' },
  publishedAt: '2026-10-01T09:00:00Z',
  updatedAt: null,
  readingMinutes: 4,
  body: '## Opening\n\nUse **The Parliament** first.',
  canEdit: true,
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
function renderAt(path, api = {}) {
  const routes = {
    'GET /api/users/me': ok(creator),
    'GET /api/system/gamedata': ok({ eternals, items: [] }),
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
            <MemoryRouter initialEntries={[path]}>
              <Routes>
                <Route path="guides" element={<p>All guides</p>} />
                <Route path="guides/new" element={<NewGuidePage />} />
                <Route path="guides/:id" element={<SavedGuide />} />
              </Routes>
            </MemoryRouter>
          </CurrentUserProvider>
        </AppProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function SavedGuide() {
  const { id } = useParams();
  return <p>Guide {id}</p>;
}

function field(name) {
  return screen.getByRole('textbox', { name: new RegExp(`^${name}`) });
}

function fill(name, value) {
  fireEvent.change(field(name), { target: { value } });
}

function chooseEternal(name) {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Topic/ }));
  fireEvent.click(screen.getByRole('option', { name }));
}

function sentBody(method, url) {
  const [, options] = fetch.mock.calls.find(([calledUrl, calledOptions]) => (
    calledUrl === url && calledOptions?.method === method
  ));
  return JSON.parse(options.body);
}

describe('NewGuidePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ['a visitor who isn\'t signed in', { 'GET /api/users/me': status(401) }],
    ['a reader who isn\'t a creator', { 'GET /api/users/me': ok({ ...creator, role: 'User' }) }],
    ['a creator with no username', { 'GET /api/users/me': ok({ ...creator, username: null }) }],
  ])('shows %s the not found page', async (label, api) => {
    renderAt('/guides/new', api);

    expect(await screen.findByRole('heading', { name: 'Lost in the tower' })).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /^Title/ })).not.toBeInTheDocument();
  });

  it('shows a skeleton until it knows who\'s signed in', () => {
    renderAt('/guides/new', { 'GET /api/users/me': never() });

    expect(screen.getByRole('progressbar', { name: 'Loading the editor' })).toBeInTheDocument();
  });

  it('starts empty, as a general guide', async () => {
    renderAt('/guides/new');

    expect(await screen.findByRole('heading', { name: 'Write a guide' })).toBeInTheDocument();
    expect(field('Title')).toHaveValue('');
    expect(field('Summary')).toHaveValue('');
    expect(field('Body')).toHaveValue('');
    expect(screen.getByRole('combobox', { name: /Topic/ })).toHaveTextContent('General');
  });

  it('offers General and every eternal the game data lists', async () => {
    renderAt('/guides/new');

    fireEvent.mouseDown(await screen.findByRole('combobox', { name: /Topic/ }));

    await waitFor(() => {
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['General', 'Ravah', 'Vaton']);
    });
  });

  it('still works with General when the eternals can\'t be loaded', async () => {
    renderAt('/guides/new', { 'GET /api/system/gamedata': status(500) });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    fireEvent.mouseDown(screen.getByRole('combobox', { name: /Topic/ }));
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['General']);
  });

  it('needs a title, a summary and a body before it can publish', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });
    const publish = screen.getByRole('button', { name: 'Publish' });

    expect(publish).toBeDisabled();
    fill('Title', 'Ravah 101');
    fill('Summary', 'Getting started.');
    expect(publish).toBeDisabled();
    fill('Body', 'Play safe.');
    expect(publish).toBeEnabled();
  });

  it('treats a field of only spaces as empty', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });

    fill('Title', '   ');
    fill('Summary', 'Getting started.');
    fill('Body', 'Play safe.');

    expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled();
  });

  it('caps the title and summary at the lengths the API allows', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });

    expect(field('Title')).toHaveAttribute('maxlength', '60');
    expect(field('Summary')).toHaveAttribute('maxlength', '300');
  });

  it('says when there\'s nothing to preview yet', async () => {
    renderAt('/guides/new');

    fireEvent.click(await screen.findByRole('tab', { name: 'Preview' }));

    expect(screen.getByText('Nothing to preview yet.')).toBeInTheDocument();
  });

  it('previews the body as the guide will show it, and keeps it on going back', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });
    fill('Body', '## Opening\n\nUse **The Parliament**.');

    fireEvent.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.getByRole('heading', { level: 3, name: 'Opening' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Write' }));

    expect(field('Body')).toHaveValue('## Opening\n\nUse **The Parliament**.');
  });

  it('warns about links and images that will show as plain text', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });

    const body = '[Fine](/eternals) [Bad](javascript:void) ![Shot](https://example.com/shot.png) '
      + '![Mail](mailto:hi@example.com)';
    fill('Body', body);

    expect(screen.getByText(/can't be used, and will show as plain text/))
      .toHaveTextContent('javascript:void, mailto:hi@example.com');
  });

  it('publishes what was written, trimmed, without an author, and lands on the new guide', async () => {
    renderAt('/guides/new', { 'POST /api/guides': ok({ ...ravah101, id: 9 }, 201) });
    await screen.findByRole('heading', { name: 'Write a guide' });
    await screen.findByRole('combobox', { name: /Topic/ });

    fill('Title', '  Vaton 101 ');
    chooseEternal('Vaton');
    fill('Summary', ' Getting started. ');
    fill('Body', '\nPlay safe.\n\n');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Guide 9')).toBeInTheDocument();
    expect(sentBody('POST', '/api/guides')).toEqual({
      title: 'Vaton 101',
      summary: 'Getting started.',
      body: 'Play safe.',
      eternalSlug: 'vaton',
    });
  });

  it('publishes a general guide with no eternal', async () => {
    renderAt('/guides/new', { 'POST /api/guides': ok({ ...ravah101, id: 9 }, 201) });
    await screen.findByRole('heading', { name: 'Write a guide' });

    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    await screen.findByText('Guide 9');
    expect(sentBody('POST', '/api/guides').eternalSlug).toBeNull();
  });

  it('can\'t be published twice while it\'s publishing', async () => {
    renderAt('/guides/new', { 'POST /api/guides': never() });
    await screen.findByRole('heading', { name: 'Write a guide' });
    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Publish' })).toBeDisabled());
  });

  it('keeps what was written and says why when the API refuses it', async () => {
    renderAt('/guides/new', {
      'POST /api/guides': ok({ detail: 'Only creators can write guides.' }, 403),
    });
    await screen.findByRole('heading', { name: 'Write a guide' });
    fill('Title', 'Ranked basics');
    fill('Summary', 'What to know first.');
    fill('Body', 'Play safe.');

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only creators can write guides.');
    expect(field('Title')).toHaveValue('Ranked basics');
    expect(screen.getByRole('button', { name: 'Publish' })).toBeEnabled();
  });

  it('cancels back to all the guides', async () => {
    renderAt('/guides/new');

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(await screen.findByText('All guides')).toBeInTheDocument();
  });

  it('asks before cancelling written changes, and can keep writing', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });
    fill('Title', 'Ranked basics');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('All guides')).not.toBeInTheDocument();
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(field('Title')).toHaveValue('Ranked basics');
  });

  it('discards written changes once confirmed', async () => {
    renderAt('/guides/new');
    await screen.findByRole('heading', { name: 'Write a guide' });
    fill('Title', 'Ranked basics');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Discard' }));

    expect(await screen.findByText('All guides')).toBeInTheDocument();
  });
});
