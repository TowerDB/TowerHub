import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { newsSorts } from '../content/news';
import { sortOptions } from '../content/sort';
import { useSortParam } from './useSortParam';

function renderSort(path, options = sortOptions) {
  return renderHook(
    () => ({ param: useSortParam(options), location: useLocation() }),
    { wrapper: ({ children }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter> },
  ).result;
}

describe('useSortParam', () => {
  it('reads the sort from the address', () => {
    expect(renderSort('/guides?sort=top').current.param[0]).toBe('top');
  });

  it.each([
    ['no sort', '/guides', sortOptions],
    ['a sort it doesn\'t know', '/guides?sort=hot', sortOptions],
    ['a sort the list doesn\'t offer', '/news?sort=top', newsSorts],
  ])('falls back to the first option for %s', (_, path, options) => {
    expect(renderSort(path, options).current.param[0]).toBe('latest');
  });

  it('puts the sort chosen in the address, keeping the rest, and leaves the default out', () => {
    const result = renderSort('/guides?page=2');

    act(() => result.current.param[1]('trending'));
    expect(result.current.param[0]).toBe('trending');
    expect(result.current.location.search).toBe('?page=2&sort=trending');

    act(() => result.current.param[1]('latest'));
    expect(result.current.param[0]).toBe('latest');
    expect(result.current.location.search).toBe('?page=2');
  });
});
