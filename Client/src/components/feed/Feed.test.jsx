import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../ThemeProvider';
import { Feed } from './Feed';

const posts = ['First', 'Second', 'Third'].map((title, index) => ({ id: index + 1, title }));

// Loads `posts` unless given another load.
function renderFeed({
  load = vi.fn(() => Promise.resolve({ items: posts, total: posts.length })),
  ...props
} = {}) {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <Feed
          title="Posts"
          to="/posts"
          list={load}
          getKey={(post) => post.id}
          getCard={(post) => ({ to: `/posts/${post.id}`, title: post.title })}
          {...props}
        />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return load;
}

function sortButtons() {
  return within(screen.getByRole('group', { name: 'Sort' })).getAllByRole('button');
}

describe('Feed', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the first three in the default sort under its title, with a link to them all', async () => {
    const load = renderFeed();

    const feed = screen.getByRole('region', { name: 'Posts' });
    expect(await within(feed).findByRole('heading', { name: 'First' })).toBeInTheDocument();
    expect(within(feed).getAllByRole('heading', { level: 3 }).map((title) => title.textContent))
      .toEqual(['First', 'Second', 'Third']);
    expect(load).toHaveBeenCalledWith({ sort: 'latest', pageSize: 3 }, expect.any(AbortSignal));
    expect(screen.getByRole('button', { name: 'Latest' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/posts');
  });

  it('offers latest, trending and top by default', () => {
    renderFeed();

    expect(sortButtons().map((button) => button.textContent)).toEqual(['Latest', 'Trending', 'Top']);
  });

  it('loads again in the sort chosen, and links to the whole list in it', async () => {
    const load = renderFeed();
    await screen.findByRole('heading', { name: 'First' });

    fireEvent.click(screen.getByRole('button', { name: 'Trending' }));

    expect(load).toHaveBeenLastCalledWith({ sort: 'trending', pageSize: 3 }, expect.any(AbortSignal));
    expect(screen.getByRole('button', { name: 'Trending' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/posts?sort=trending');
    expect(await screen.findByRole('heading', { name: 'First' })).toBeInTheDocument();
  });

  it('offers only the sorts it is given, the first being the default', () => {
    const load = renderFeed({
      sortOptions: [
        { value: 'trending', label: 'Trending' },
        { value: 'latest', label: 'Latest' },
      ],
    });

    expect(sortButtons().map((button) => button.textContent)).toEqual(['Trending', 'Latest']);
    expect(load).toHaveBeenCalledWith({ sort: 'trending', pageSize: 3 }, expect.any(AbortSignal));
    expect(screen.getByRole('link', { name: 'View all' })).toHaveAttribute('href', '/posts');
  });

  it('loads as many as it is given a count of, with a skeleton card for each', () => {
    const load = renderFeed({ count: 5, load: vi.fn(() => new Promise(() => {})) });

    expect(load).toHaveBeenCalledWith({ sort: 'latest', pageSize: 5 }, expect.any(AbortSignal));
    expect(screen.getByRole('progressbar', { name: 'Loading posts' }).children).toHaveLength(5);
  });

  it('loads its cards\' images at once rather than lazily', async () => {
    renderFeed({
      getCard: (post) => ({ to: `/posts/${post.id}`, title: post.title, imageUrl: `${post.id}.webp` }),
    });

    const card = (await screen.findByRole('heading', { name: 'First' })).closest('a');
    expect(within(card).getByRole('presentation')).toHaveAttribute('loading', 'eager');
  });

  it('shows skeleton cards while it loads', () => {
    renderFeed({ load: () => new Promise(() => {}) });

    expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
  });

  it('says when there\'s nothing yet', async () => {
    renderFeed({ load: () => Promise.resolve({ items: [], total: 0 }) });

    expect(await screen.findByText('Nothing here yet.')).toBeInTheDocument();
  });
});
