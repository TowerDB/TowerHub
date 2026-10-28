import { act, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useFilters } from './useFilters';

const config = {
  search: { initial: '', match: (item, search) => item.name.includes(search) },
  slot: { initial: 'All', match: (item, slot) => slot === 'All' || item.slot === slot },
  // Applied by a server, so it has nothing to match against here.
  patch: { initial: null },
};

const items = [
  { name: 'Wrath Cleaver', slot: 'Weapon' },
  { name: 'Radiant Crown', slot: 'Crown' },
  { name: 'Forgefire Crown', slot: 'Crown' },
];

const queryConfig = {
  category: { initial: '' },
  tags: { initial: [] },
};

function createWrapper(path = '/') {
  return function Wrapper({ children }) {
    return createElement(MemoryRouter, { initialEntries: [path] }, children);
  };
}

function useFiltersWithLocation(filterConfig) {
  return {
    filters: useFilters(filterConfig),
    location: useLocation(),
    navigate: useNavigate(),
  };
}

function renderFilters(path) {
  return renderHook(() => useFilters(config), { wrapper: createWrapper(path) }).result;
}

// The filters take up a change once the inputs have been still for 250ms.
function settle() {
  act(() => vi.advanceTimersByTime(250));
}

describe('useFilters', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts each filter at its initial value, which counts as unfiltered', () => {
    const filters = renderFilters();

    expect(filters.current.values).toEqual({ search: '', slot: 'All', patch: null });
    expect(filters.current.isFiltered).toBe(false);
    expect(filters.current.apply(items)).toEqual(items);
  });

  it('keeps the items that pass every filter with a match test', () => {
    const filters = renderFilters();

    act(() => filters.current.setValue('slot', 'Crown'));
    act(() => filters.current.setValue('patch', '0.23.0'));
    settle();

    expect(filters.current.isFiltered).toBe(true);
    expect(filters.current.apply(items).map((item) => item.name))
      .toEqual(['Radiant Crown', 'Forgefire Crown']);

    act(() => filters.current.setValue('search', 'Radiant'));
    settle();

    expect(filters.current.apply(items).map((item) => item.name)).toEqual(['Radiant Crown']);
  });

  it('shows a change in its input at once, but filters by it only once the input has been still', () => {
    const filters = renderFilters();

    act(() => filters.current.bind('search').onChange('Crown'));
    expect(filters.current.bind('search').value).toBe('Crown');
    expect(filters.current.values.search).toBe('');

    act(() => vi.advanceTimersByTime(249));
    expect(filters.current.apply(items)).toEqual(items);

    act(() => vi.advanceTimersByTime(1));
    expect(filters.current.values.search).toBe('Crown');
    expect(filters.current.apply(items).map((item) => item.name))
      .toEqual(['Radiant Crown', 'Forgefire Crown']);
  });

  it('puts every filter back to its initial value on reset', () => {
    const filters = renderFilters();
    act(() => filters.current.setValue('search', 'Crown'));
    act(() => filters.current.setValue('slot', 'Crown'));
    settle();

    act(() => filters.current.reset());
    expect(filters.current.bind('search').value).toBe('');
    settle();

    expect(filters.current.values).toEqual({ search: '', slot: 'All', patch: null });
    expect(filters.current.isFiltered).toBe(false);
  });

  it('hands its values to a source, which loads the results from the server a page at a time', () => {
    const load = vi.fn(() => new Promise(() => {}));
    const filters = renderHook(
      () => useFilters(config, { pageSize: 9, load }),
      { wrapper: createWrapper() },
    ).result;

    expect(load).toHaveBeenCalledWith(
      { search: '', slot: 'All', patch: null, page: 1, pageSize: 9 },
      expect.any(AbortSignal),
    );
    expect(filters.current.pages).toMatchObject({ results: null, isLoading: true, pageSize: 9 });
  });

  it('has no pages without a source', () => {
    expect(renderFilters().current.pages).toBeNull();
  });

  it('keeps the same values when a filter is set to the value it already has', () => {
    const filters = renderFilters();
    const before = filters.current.values;

    act(() => filters.current.setValue('slot', 'All'));
    settle();

    expect(filters.current.values).toBe(before);
  });

  it('starts with the filters the address asks for, a list from its key repeated', () => {
    const result = renderHook(
      () => useFiltersWithLocation(queryConfig),
      { wrapper: createWrapper('/news?category=Patch&tags=Mobile&tags=Nuker&sort=top') },
    ).result;

    expect(result.current.filters.values).toEqual({ category: 'Patch', tags: ['Mobile', 'Nuker'] });
    expect(result.current.filters.bind('category').value).toBe('Patch');
    expect(result.current.filters.isFiltered).toBe(true);

    settle();
    expect(result.current.location.search).toBe('?category=Patch&tags=Mobile&tags=Nuker&sort=top');
  });

  it('puts the filters in the address once they settle, keeping the rest, and leaves out initial values', () => {
    const result = renderHook(
      () => useFiltersWithLocation(queryConfig),
      { wrapper: createWrapper('/news?category=Patch&sort=top') },
    ).result;

    act(() => result.current.filters.setValue('category', 'Event'));
    expect(result.current.location.search).toBe('?category=Patch&sort=top');
    settle();
    expect(result.current.location.search).toBe('?category=Event&sort=top');
    expect(result.current.filters.bind('category').value).toBe('Event');

    act(() => result.current.filters.setValue('tags', ['Mobile', 'Nuker']));
    settle();
    expect(result.current.location.search).toBe('?category=Event&sort=top&tags=Mobile&tags=Nuker');

    act(() => result.current.filters.reset());
    settle();
    expect(result.current.location.search).toBe('?sort=top');
    expect(result.current.filters.values).toEqual({ category: '', tags: [] });
  });

  it('takes up the filters of an address it\'s led to, such as by a link', () => {
    const result = renderHook(
      () => useFiltersWithLocation(queryConfig),
      { wrapper: createWrapper('/news?category=Patch') },
    ).result;

    act(() => result.current.navigate('/news?category=Event&tags=Mobile'));
    expect(result.current.filters.bind('category').value).toBe('Event');
    expect(result.current.filters.bind('tags').value).toEqual(['Mobile']);
    settle();
    expect(result.current.filters.values).toEqual({ category: 'Event', tags: ['Mobile'] });
    expect(result.current.location.search).toBe('?category=Event&tags=Mobile');

    act(() => result.current.navigate('/news'));
    expect(result.current.filters.bind('category').value).toBe('');
  });

  it('keeps an unsettled input when only the rest of the address changes, such as the sort', () => {
    const result = renderHook(
      () => useFiltersWithLocation(queryConfig),
      { wrapper: createWrapper('/news?category=Patch') },
    ).result;

    act(() => result.current.filters.setValue('category', 'Event'));
    act(() => result.current.navigate('/news?category=Patch&sort=top', { replace: true }));
    expect(result.current.filters.bind('category').value).toBe('Event');
    settle();
    expect(result.current.location.search).toBe('?category=Event&sort=top');
  });
});
