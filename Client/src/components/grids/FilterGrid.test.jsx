import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFilters } from '../../utilities/hooks/useFilters';
import { SelectFilter } from '../filters/SelectFilter';
import { ThemeProvider } from '../providers/ThemeProvider';
import { FilterGrid } from './FilterGrid';

// Thirty posts that alternate between patch notes and events.
const posts = Array.from({ length: 30 }, (_, index) => ({
  slug: `post-${index + 1}`,
  title: `${index % 2 === 0 ? 'Patch notes' : 'Event'} ${index + 1}`,
  category: index % 2 === 0 ? 'Patch' : 'Event',
}));

const filterConfig = {
  search: { initial: '' },
  category: { initial: '' },
};

const categories = [
  { value: 'Patch', label: 'Patch' },
  { value: 'Event', label: 'Event' },
];

function Posts({ variant, source, titleLabel, columns, extraFilters = 0, activeExtra = 0 }) {
  const filters = useFilters(filterConfig, source);

  return (
    <FilterGrid
      variant={variant}
      filters={filters}
      search={{ label: 'Search', ...filters.bind('search') }}
      loadingLabel="Loading posts"
      display={{
        getKey: (post) => post.slug,
        getCard: (post) => ({ to: `/news/${post.slug}`, overline: post.category, title: post.title }),
        getRow: (post) => ({
          to: `/news/${post.slug}`,
          imageUrl: `${post.slug}.webp`,
          title: post.title,
          subtitle: post.category,
        }),
        titleLabel,
        columns,
      }}
    >
      <SelectFilter label="Category" options={categories} {...filters.bind('category')} />
      {
        Array.from({ length: extraFilters }, (_, index) => (
          <SelectFilter
            key={index}
            label={`Extra ${index + 1}`}
            options={categories}
            value=""
            isActive={index + 1 === activeExtra}
            onChange={() => {}}
          />
        ))
      }
    </FilterGrid>
  );
}

// A source whose loads wait for the test to answer them, in the order they were asked for.
function createSource(pageSize) {
  const requests = [];
  const load = vi.fn((query) => new Promise((resolve) => requests.push({ query, resolve })));
  return { source: { pageSize, load }, requests };
}

// Answers a request with the page of posts it asked for, as the server would filter them.
async function answer(request, available = posts) {
  const { page, pageSize, search: text, category } = request.query;
  const matching = available.filter(
    (post) => post.title.includes(text) && (!category || post.category === category),
  );
  await act(async () => request.resolve({
    items: matching.slice((page - 1) * pageSize, page * pageSize),
    total: matching.length,
  }));
}

// Cards come nine to a page and rows twenty, as the pages that use them ask for. Returns the
// requests the server has been sent, for the test to answer.
function renderPosts({ variant, ...props }) {
  const { source, requests } = createSource(variant === 'list' ? 20 : 9);
  render(
    <ThemeProvider>
      <MemoryRouter>
        <Posts variant={variant} source={source} {...props} />
      </MemoryRouter>
    </ThemeProvider>,
  );
  return requests;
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
  fireEvent.mouseDown(screen.getByRole('combobox', { name: /Category/ }));
  fireEvent.click(screen.getByRole('option', { name: label }));
  settle();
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
      const requests = renderPosts({ variant: 'card' });

      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
      expect(screen.queryByRole('list')).not.toBeInTheDocument();
      expect(requests[0].query).toEqual({ search: '', category: '', page: 1, pageSize: 9 });
    });

    it('shows each page as it comes, with placeholders for the next while it loads', async () => {
      const requests = renderPosts({ variant: 'card' });
      await answer(requests[0]);

      expect(shownTitles()).toHaveLength(9);
      expect(shownTitles()[0]).toBe('Patch notes 1');
      expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/news/post-1');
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
      const requests = renderPosts({ variant: 'card' });
      await answer(requests[0]);
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      await answer(requests[1]);
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      await answer(requests[2]);
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      await answer(requests[3]);

      expect(shownTitles()).toHaveLength(30);
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
    });

    it('asks the server for the filters, starting again from the first page', async () => {
      const requests = renderPosts({ variant: 'card' });
      await answer(requests[0]);
      fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
      await answer(requests[1]);

      chooseCategory('Event');

      expect(requests[2].query).toEqual({ search: '', category: 'Event', page: 1, pageSize: 9 });
      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();

      await answer(requests[2]);
      expect(shownTitles()).toHaveLength(9);
      expect(shownTitles().every((title) => title.startsWith('Event'))).toBe(true);
      expect(screen.getByText('15 results')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Load more' })).toBeInTheDocument();
    });
  });

  describe('list variant', () => {
    it('shows placeholder rows while the results load', () => {
      renderPosts({ variant: 'list' });

      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();
    });

    it('shows a page of rows, and asks the server for the page chosen', async () => {
      const requests = renderPosts({ variant: 'list' });
      await answer(requests[0]);

      expect(shownTitles()).toHaveLength(20);
      expect(screen.getAllByRole('link')[0]).toHaveAttribute('href', '/news/post-1');

      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
      expect(requests[1].query).toMatchObject({ page: 2 });
      expect(screen.getByRole('progressbar', { name: 'Loading posts' })).toBeInTheDocument();

      await answer(requests[1]);
      expect(shownTitles()).toEqual(posts.slice(20).map((post) => post.title));
    });

    it('draws each row as a link with its icon, title and subtitle, then a cell for each column', async () => {
      const requests = renderPosts({
        variant: 'list',
        columns: [{ label: 'Slug', getValue: (post) => post.slug }],
      });
      await answer(requests[0]);

      const row = screen.getAllByRole('link')[0];
      expect(row).toHaveAttribute('href', '/news/post-1');
      expect(within(row).getByRole('presentation')).toHaveAttribute('src', 'post-1.webp');
      expect(within(row).getByRole('heading', { level: 3 })).toHaveTextContent('Patch notes 1');
      expect(row).toHaveTextContent(/^Patch notes 1Patchpost-1$/);
    });

    it('heads the rows with column labels, in the rows and while they load', async () => {
      const columns = [{ label: 'Type', getValue: (post) => post.category }];
      renderPosts({ variant: 'list', titleLabel: 'Post', columns });
      const skeleton = screen.getByRole('progressbar', { name: 'Loading posts' });
      expect(within(skeleton).getByText('Post')).toBeInTheDocument();
      expect(within(skeleton).getByText('Type')).toBeInTheDocument();

      cleanup();
      const requests = renderPosts({ variant: 'list', titleLabel: 'Post', columns });
      await answer(requests[0]);
      expect(screen.getByText('Post')).toBeInTheDocument();
      expect(screen.getByText('Type')).toBeInTheDocument();
      expect(shownTitles()).toHaveLength(20);
    });

    it('goes back to the first page when a filter changes', async () => {
      const requests = renderPosts({ variant: 'list' });
      await answer(requests[0]);
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
      await answer(requests[1]);

      search('Patch');
      expect(requests[2].query).toMatchObject({ search: 'Patch', page: 1 });

      await answer(requests[2]);
      expect(shownTitles()).toHaveLength(15);
      expect(shownTitles()[0]).toBe('Patch notes 1');
      expect(screen.queryByRole('navigation', { name: 'pagination navigation' })).not.toBeInTheDocument();
    });

    it('scrolls back up to the rows after a page change, if they start above the screen', async () => {
      Element.prototype.scrollIntoView = vi.fn();
      const top = vi.spyOn(Element.prototype, 'getBoundingClientRect');
      const requests = renderPosts({ variant: 'list' });
      await answer(requests[0]);

      top.mockReturnValue({ top: 200 });
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
      await answer(requests[1]);

      top.mockReturnValue({ top: -800 });
      fireEvent.click(screen.getByRole('button', { name: 'Go to page 1' }));
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();
    });
  });

  it('counts the results the filters leave, and clears them back to every result', async () => {
    const requests = renderPosts({ variant: 'card' });
    await answer(requests[0]);
    expect(screen.getByText('30 results')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();

    search('Event 1');
    await answer(requests[1]);
    expect(screen.getByText('5 results')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    settle();
    await answer(requests[2]);
    expect(screen.getByText('30 results')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('shows three filters and folds the rest behind a More filters button', () => {
    renderPosts({ variant: 'card', extraFilters: 3 });
    const toggle = screen.getByRole('button', { name: 'More filters' });

    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Category/ })).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Extra 1/ })).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Extra 2/ })).toBeVisible();
    expect(screen.queryByRole('combobox', { name: /Extra 3/ })).not.toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Fewer filters' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('combobox', { name: /Extra 3/ })).toBeVisible();
  });

  it('gives active filters the visible slots ahead of inactive ones', () => {
    renderPosts({ variant: 'card', extraFilters: 3, activeExtra: 3 });

    expect(screen.getByRole('combobox', { name: /Extra 3/ })).toBeVisible();
    expect(screen.queryByRole('combobox', { name: /Extra 2/ })).not.toBeInTheDocument();
  });

  it('has no More filters button when every filter fits', () => {
    renderPosts({ variant: 'card' });

    expect(screen.queryByRole('button', { name: 'More filters' })).not.toBeInTheDocument();
  });

  it('says when nothing matches the filters', async () => {
    const requests = renderPosts({ variant: 'list' });
    await answer(requests[0]);

    search('Tournament');
    await answer(requests[1]);

    expect(screen.getByText('0 results')).toBeInTheDocument();
    expect(screen.getByText('Nothing matches these filters.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('says when there\'s nothing to show yet', async () => {
    const requests = renderPosts({ variant: 'card' });
    await answer(requests[0], []);

    expect(screen.getByText('Nothing here yet.')).toBeInTheDocument();
  });
});
