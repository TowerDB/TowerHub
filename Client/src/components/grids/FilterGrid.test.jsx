import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFilters } from '../../utilities/hooks/useFilters';
import { SelectFilter } from '../filters/SelectFilter';
import { ThemeProvider } from '../ThemeProvider';
import { FilterGrid } from './FilterGrid';

// Thirty posts that alternate between patch notes and events.
const posts = Array.from({ length: 30 }, (_, index) => ({
  slug: `post-${index + 1}`,
  title: `${index % 2 === 0 ? 'Patch notes' : 'Event'} ${index + 1}`,
  category: index % 2 === 0 ? 'Patch' : 'Event',
}));

const filterConfig = {
  search: { initial: '', match: (post, search) => post.title.includes(search) },
  category: { initial: '', match: (post, category) => !category || post.category === category },
};

const categories = [
  { value: '', label: 'All' },
  { value: 'Patch', label: 'Patch' },
  { value: 'Event', label: 'Event' },
];

function Posts({ variant, items = posts, source, isLoading = false, titleLabel, columns }) {
  const filters = useFilters(filterConfig, source);

  return (
    <FilterGrid
      variant={variant}
      items={items}
      filters={filters}
      search={{ label: 'Search', ...filters.bind('search') }}
      isLoading={isLoading}
      loadingLabel="Loading posts"
      getKey={(post) => post.slug}
      getCard={
        (post) => ({ to: `/news/${post.slug}`, overline: post.category, title: post.title })
      }
      getRow={
        (post) => ({
          to: `/news/${post.slug}`,
          imageUrl: `${post.slug}.webp`,
          title: post.title,
          subtitle: post.category,
        })
      }
      titleLabel={titleLabel}
      columns={columns}
    >
      <SelectFilter label="Category" options={categories} {...filters.bind('category')} />
    </FilterGrid>
  );
}

function renderPosts(props) {
  render(
    <ThemeProvider>
      <MemoryRouter>
        <Posts {...props} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

function shownTitles() {
  return within(screen.getAllByRole('list')[0]).getAllByRole('heading').map((title) => title.textContent);
}

// The filters take up a change once the inputs have been still for 250ms.
function settle() {
  act(() => vi.advanceTimersByTime(250));
}

function search(text) {
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), { target: { value: text } });
  settle();
}

function chooseCategory(label) {
  fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Category/ }));
  fireEvent.click(screen.getByRole('option', { name: label }));
  settle();
}

// A source whose loads wait for the test to answer them, in the order they were asked for.
function createSource(pageSize) {
  const requests = [];
  const load = vi.fn((query) => new Promise((resolve) => requests.push({ query, resolve })));
  return { source: { pageSize, load }, requests };
}

// Answers a request with the page of posts it asked for.
async function answer(request) {
  const { page, pageSize } = request.query;
  await act(async () => request.resolve({
    items: posts.slice((page - 1) * pageSize, page * pageSize),
    total: posts.length,
  }));
}

describe('FilterGrid', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    delete Element.prototype.scrollIntoView;
  });

  describe('card variant', () => {
    it('shows placeholder cards while the results load', () => {
      renderPosts({ variant: 'card', items: null, isLoading: true });

      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
      expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });

    it('shows a set of cards, and Load more adds the next set until every card shows', () => {
      renderPosts({ variant: 'card' });

      expect(shownTitles()).toHaveLength(9);
      expect(shownTitles()[0]).toBe('Patch notes 1');
      expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/news/post-1');

      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      expect(shownTitles()).toHaveLength(18);

      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      expect(shownTitles()).toHaveLength(27);

      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      expect(shownTitles()).toHaveLength(30);
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    });

    it('goes back to the first set when a filter changes', () => {
      renderPosts({ variant: 'card' });
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

      chooseCategory('Event');

      expect(shownTitles()).toHaveLength(9);
      expect(shownTitles().every((title) => title.startsWith('Event'))).toBe(true);
      expect(screen.getByText('15 results')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Load more' })).toBeInTheDocument();
    });
  });

  describe('list variant', () => {
    it('shows placeholder rows while the results load', () => {
      renderPosts({ variant: 'list', items: null, isLoading: true });

      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
    });

    it('shows a page of rows, with page controls to move between pages', () => {
      renderPosts({ variant: 'list' });

      expect(shownTitles()).toHaveLength(20);
      expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/news/post-1');

      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));

      expect(shownTitles()).toEqual(posts.slice(20).map((post) => post.title));
    });

    it('draws each row as a link with its icon, title and subtitle, then a cell for each column', () => {
      renderPosts({ variant: 'list', columns: [{ label: 'Slug', getValue: (post) => post.slug }] });

      const row = screen.getAllByRole('link')[0];
      expect(row).toHaveAttribute('href', '/news/post-1');
      expect(within(row).getByRole('presentation')).toHaveAttribute('src', 'post-1.webp');
      expect(within(row).getByRole('heading', { level: 3 })).toHaveTextContent('Patch notes 1');
      expect(row).toHaveTextContent(/^Patch notes 1Patchpost-1$/);
    });

    it('heads the rows with column labels, in the rows and while they load', () => {
      const columns = [{ label: 'Type', getValue: (post) => post.category }];
      renderPosts({ variant: 'list', items: null, isLoading: true, titleLabel: 'Post', columns });
      const skeleton = screen.getByRole('progressbar', { name: 'Loading posts' });
      expect(within(skeleton).getByText('Post')).toBeInTheDocument();
      expect(within(skeleton).getByText('Type')).toBeInTheDocument();

      cleanup();
      renderPosts({ variant: 'list', titleLabel: 'Post', columns });
      expect(screen.getByText('Post')).toBeInTheDocument();
      expect(screen.getByText('Type')).toBeInTheDocument();
      expect(shownTitles()).toHaveLength(20);
    });

    it('goes back to the first page when a filter changes', () => {
      renderPosts({ variant: 'list' });
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));

      search('Patch');

      expect(shownTitles()).toHaveLength(15);
      expect(shownTitles()[0]).toBe('Patch notes 1');
      expect(screen.queryByRole('navigation', { name: 'pagination navigation' })).not.toBeInTheDocument();
    });

    it('scrolls back up to the rows after a page change, if they start above the screen', () => {
      Element.prototype.scrollIntoView = vi.fn();
      const top = vi.spyOn(Element.prototype, 'getBoundingClientRect');
      renderPosts({ variant: 'list' });

      top.mockReturnValue({ top: 200 });
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();

      top.mockReturnValue({ top: -800 });
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 1' }));
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();
    });
  });

  describe('with pages from a server', () => {
    it('shows each card page as it comes, with placeholders for the next while it loads', async () => {
      const { source, requests } = createSource(9);
      renderPosts({ variant: 'card', source });
      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
      expect(requests[0].query).toEqual({ search: '', category: '', page: 1, pageSize: 9 });

      await answer(requests[0]);
      expect(shownTitles()).toHaveLength(9);
      expect(screen.getByText('30 results')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      expect(requests[1].query).toMatchObject({ page: 2 });
      expect(shownTitles()).toHaveLength(9);
      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();

      await answer(requests[1]);
      expect(shownTitles()).toHaveLength(18);
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });

    it('stops offering Load more once the server has sent every card', async () => {
      const { source, requests } = createSource(20);
      renderPosts({ variant: 'card', source });
      await answer(requests[0]);

      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      await answer(requests[1]);

      expect(shownTitles()).toHaveLength(30);
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    });

    it('asks the server for the page of rows chosen', async () => {
      const { source, requests } = createSource(20);
      renderPosts({ variant: 'list', source });
      await answer(requests[0]);
      expect(shownTitles()).toHaveLength(20);

      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
      expect(requests[1].query).toMatchObject({ page: 2 });
      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();

      await answer(requests[1]);
      expect(shownTitles()).toEqual(posts.slice(20).map((post) => post.title));
    });

    it('sends the server the filters, starting again from the first page', async () => {
      const { source, requests } = createSource(9);
      renderPosts({ variant: 'card', source });
      await answer(requests[0]);
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      await answer(requests[1]);

      chooseCategory('Event');

      expect(requests[2].query).toEqual({ search: '', category: 'Event', page: 1, pageSize: 9 });
      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
    });
  });

  it('counts the results the filters leave, and clears them back to every result', () => {
    renderPosts({ variant: 'card' });
    expect(screen.getByText('30 results')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();

    search('Event 1');
    expect(screen.getByText('5 results')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    settle();
    expect(screen.getByText('30 results')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('folds the other filters behind a Filters button, keeping the search in view', () => {
    renderPosts({ variant: 'card' });
    const toggle = screen.getByRole('button', { name: 'Filters' });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeVisible();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('combobox', { name: /Category/ })).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('combobox', { name: /Category/ })).toBeInTheDocument();
  });

  it('keeps a filter that narrows the results in view while the others are folded', () => {
    renderPosts({ variant: 'card' });
    chooseCategory('Event');
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));

    expect(screen.getByRole('combobox', { name: /Category/ })).toBeVisible();
  });

  it('says when nothing matches the filters', () => {
    renderPosts({ variant: 'list' });

    search('Tournament');

    expect(screen.getByText('0 results')).toBeInTheDocument();
    expect(screen.getByText('Nothing matches these filters.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('says when there\'s nothing to show yet', () => {
    renderPosts({ variant: 'card', items: [] });

    expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
  });
});
