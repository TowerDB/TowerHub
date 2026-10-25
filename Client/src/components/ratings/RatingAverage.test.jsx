import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useRating } from '../../utilities/hooks/useRating';
import { CurrentUserProvider } from '../providers/CurrentUserProvider';
import { ThemeProvider } from '../providers/ThemeProvider';
import { ToastProvider } from '../providers/ToastProvider';
import { RatingAverage } from './RatingAverage';

const url = '/api/ratings/guides/7';

const member = { id: 2, username: 'Vaton', avatarUrl: null, role: 'User', isBanned: false };

function summary(details = {}) {
  return { average: null, count: 0, mine: null, canRate: true, ...details };
}

function Rated() {
  const rating = useRating('guides', 7);

  return <RatingAverage rating={rating} target="guides" targetId={7} noun="guide" />;
}

// Answers each request from `api`, keyed by method and path. The rating is `rating`, and
// /api/users/me is signed out unless `me` is given.
function renderRated({ rating = summary(), me, api = {} } = {}) {
  const routes = {
    [`GET ${url}`]: ok(rating),
    'GET /api/users/me': me ? ok(me) : status(401),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((path, options = {}) => (
    routes[`${options.method ?? 'GET'} ${path}`] ?? status(404)
  )()));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter>
            <Rated />
          </MemoryRouter>
        </CurrentUserProvider>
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

describe('RatingAverage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the average to one decimal place, and how many rated', async () => {
    renderRated({ rating: summary({ average: 4.25, count: 12, canRate: false }) });

    expect(await screen.findByText('4.3 (12 ratings)')).toBeInTheDocument();
  });

  it('says rating, not ratings, for a single one', async () => {
    renderRated({ rating: summary({ average: 5, count: 1, canRate: false }) });

    expect(await screen.findByText('5.0 (1 rating)')).toBeInTheDocument();
  });

  it('says so when no one has rated yet', async () => {
    renderRated();

    expect(await screen.findByText('No ratings yet')).toBeInTheDocument();
  });

  it('shows a skeleton while the rating loads', () => {
    renderRated({ api: { [`GET ${url}`]: () => new Promise(() => {}) } });

    expect(screen.getByRole('progressbar', { name: 'Loading rating' })).toBeInTheDocument();
  });

  it('offers stars to rate with, none chosen until the reader rates', async () => {
    renderRated({ rating: summary({ average: 4, count: 3 }), me: member });

    expect(await screen.findByRole('radio', { name: '4 Stars' })).not.toBeChecked();
  });

  it('shows the reader\'s own rating, and sets a new one, which moves the average', async () => {
    renderRated({
      rating: summary({ average: 3, count: 2, mine: 2 }),
      me: member,
      api: { [`PUT ${url}`]: ok(summary({ average: 4, count: 2, mine: 5 })) },
    });

    expect(await screen.findByRole('radio', { name: '2 Stars' })).toBeChecked();
    expect(screen.getByText('3.0 (2 ratings)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: '5 Stars' }));

    expect(await screen.findByText('4.0 (2 ratings)')).toBeInTheDocument();
    const [, options] = fetch.mock.calls.find(([, called]) => called?.method === 'PUT');
    expect(JSON.parse(options.body)).toEqual({ value: 5 });
    expect(screen.getByRole('radio', { name: '5 Stars' })).toBeChecked();
  });

  it('keeps the earlier rating and says why when a rating can\'t be saved', async () => {
    renderRated({
      rating: summary({ average: 3, count: 1, mine: 3 }),
      me: member,
      api: { [`PUT ${url}`]: ok({ detail: 'You can\'t rate while you\'re banned.' }, 403) },
    });

    fireEvent.click(await screen.findByRole('radio', { name: '1 Star' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You can\'t rate while you\'re banned.');
    expect(screen.getByRole('radio', { name: '3 Stars' })).toBeChecked();
  });

  it('asks a visitor who is signed out to sign in when they try to rate', async () => {
    renderRated({ rating: summary({ canRate: false }) });

    fireEvent.click(await screen.findByRole('button', { name: 'Rate this guide' }));

    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link.getAttribute('href')).toMatch(/^\/api\/auth\/steam\/login\?returnUrl=/);
    expect(screen.getByRole('alert')).toHaveTextContent('Sign in to rate this guide.');
    expect(screen.queryByRole('radio', { name: '3 Stars' })).not.toBeInTheDocument();
  });

  it('tells the author they can\'t rate their own work', async () => {
    renderRated({ rating: summary({ canRate: false }), me: member });

    fireEvent.click(await screen.findByRole('button', { name: 'Rate this guide' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You can\'t rate your own guide.');
  });

  it('tells someone who is banned why they can\'t rate', async () => {
    renderRated({ rating: summary({ canRate: false }), me: { ...member, isBanned: true } });

    fireEvent.click(await screen.findByRole('button', { name: 'Rate this guide' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You can\'t rate while you\'re banned.');
  });
});
