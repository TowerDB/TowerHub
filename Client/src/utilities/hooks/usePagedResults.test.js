import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePagedResults } from './usePagedResults';

// Five results, so three pages of two.
const posts = ['a', 'b', 'c', 'd', 'e'];

// A source whose loads wait for the test to answer them, in the order they were asked for.
function createSource() {
  const requests = [];
  const load = vi.fn((query, signal) => new Promise((resolve, reject) => {
    requests.push({ query, signal, resolve, reject });
  }));
  return { source: { pageSize: 2, load }, requests };
}

// Answers a request with the page of posts it asked for.
function answer(request) {
  const { page, pageSize } = request.query;
  answerWith(request, posts.slice((page - 1) * pageSize, page * pageSize), posts.length);
}

// Answers a request with these items, out of total results, which defaults to just these.
function answerWith(request, items, total = items.length) {
  request.resolve({ items, total });
}

function renderPages(source, values = { search: '' }) {
  return renderHook(
    (props) => usePagedResults(source, props.values),
    { initialProps: { values } },
  );
}

async function renderFirstPage(source, requests) {
  const rendered = renderPages(source);
  answer(requests[0]);
  await waitFor(() => expect(rendered.result.current.results).toEqual(['a', 'b']));
  return rendered;
}

describe('usePagedResults', () => {
  it('loads the first page for the values, then counts every result and the pages they fill', async () => {
    const { source, requests } = createSource();
    const { result } = renderPages(source, { search: 'a' });

    expect(result.current).toMatchObject({ results: null, isLoading: true });
    expect(requests[0].query).toEqual({ search: 'a', page: 1, pageSize: 2 });

    answer(requests[0]);
    await waitFor(() => expect(result.current.results).toEqual(['a', 'b']));
    expect(result.current).toMatchObject({ total: 5, page: 1, pageCount: 3, isLoading: false });
  });

  it('adds the next page on loadMore, keeping the pages before it up while it loads', async () => {
    const { source, requests } = createSource();
    const { result } = await renderFirstPage(source, requests);

    act(() => result.current.loadMore());
    expect(result.current).toMatchObject({ results: ['a', 'b'], page: 1, isLoading: true });
    expect(requests[1].query).toMatchObject({ page: 2 });

    answer(requests[1]);
    await waitFor(() => expect(result.current.results).toEqual(['a', 'b', 'c', 'd']));
    expect(result.current).toMatchObject({ page: 2, isLoading: false });
  });

  it('swaps the results for the page asked for on setPage', async () => {
    const { source, requests } = createSource();
    const { result } = await renderFirstPage(source, requests);

    act(() => result.current.setPage(3));
    expect(result.current).toMatchObject({ results: null, isLoading: true });
    expect(requests[1].query).toMatchObject({ page: 3 });

    answer(requests[1]);
    await waitFor(() => expect(result.current.results).toEqual(['e']));
    expect(result.current.page).toBe(3);
  });

  it('starts over from the first page when the values change, showing none of the old results', async () => {
    const { source, requests } = createSource();
    const { result, rerender } = await renderFirstPage(source, requests);
    act(() => result.current.loadMore());
    answer(requests[1]);
    await waitFor(() => expect(result.current.page).toBe(2));

    rerender({ values: { search: 'c' } });

    expect(result.current).toMatchObject({ results: null, total: undefined, isLoading: true });
    expect(requests[2].query).toEqual({ search: 'c', page: 1, pageSize: 2 });
  });

  it('starts over from the first page when the source\'s key changes, as for a new sort', async () => {
    const { source, requests } = createSource();
    const values = { search: '' };
    const { result, rerender } = renderHook(
      (props) => usePagedResults({ ...source, key: props.sort }, values),
      { initialProps: { sort: 'latest' } },
    );
    answer(requests[0]);
    await waitFor(() => expect(result.current.results).toEqual(['a', 'b']));
    act(() => result.current.loadMore());
    answer(requests[1]);
    await waitFor(() => expect(result.current.page).toBe(2));

    rerender({ sort: 'top' });

    expect(result.current).toMatchObject({ results: null, total: undefined, isLoading: true });
    expect(requests[2].query).toEqual({ search: '', page: 1, pageSize: 2 });
  });

  it('drops a page that arrives after the values have moved on', async () => {
    const { source, requests } = createSource();
    const { result, rerender } = renderPages(source);

    rerender({ values: { search: 'c' } });
    expect(requests[0].signal.aborted).toBe(true);
    answer(requests[0]);
    answerWith(requests[1], ['c']);

    await waitFor(() => expect(result.current.results).toEqual(['c']));
  });

  it('keeps the results when the next page fails, and loads it again when asked', async () => {
    const { source, requests } = createSource();
    const { result } = await renderFirstPage(source, requests);

    act(() => result.current.loadMore());
    requests[1].reject(new Error('Something went wrong'));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current).toMatchObject({ results: ['a', 'b'], page: 1 });

    act(() => result.current.loadMore());
    expect(requests[2].query).toMatchObject({ page: 2 });
  });

  it('shows no results when the first page fails', async () => {
    const { source, requests } = createSource();
    const { result } = renderPages(source);

    requests[0].reject(new Error('Something went wrong'));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.results).toBeNull();
  });

  it('loads nothing without a source', () => {
    const { result } = renderPages(undefined);

    expect(result.current).toBeNull();
  });
});
