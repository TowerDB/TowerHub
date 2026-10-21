import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePagination } from './usePagination';

function renderPagination(initialProps) {
  return renderHook(
    ({ count, pageSize, resetKey }) => usePagination(count, pageSize, resetKey),
    { initialProps },
  );
}

describe('usePagination', () => {
  it('starts on the first of as many pages as the results need', () => {
    const { result } = renderPagination({ count: 25, pageSize: 10, resetKey: 'a' });

    expect(result.current.page).toBe(1);
    expect(result.current.pageCount).toBe(3);
  });

  it('moves to the page it\'s given', () => {
    const { result } = renderPagination({ count: 25, pageSize: 10, resetKey: 'a' });

    act(() => result.current.setPage(3));

    expect(result.current.page).toBe(3);
  });

  it('goes back to the first page when the reset key changes, even back to an earlier key', () => {
    const { result, rerender } = renderPagination({ count: 25, pageSize: 10, resetKey: 'a' });
    act(() => result.current.setPage(2));

    rerender({ count: 25, pageSize: 10, resetKey: 'b' });
    expect(result.current.page).toBe(1);

    act(() => result.current.setPage(3));
    rerender({ count: 25, pageSize: 10, resetKey: 'a' });
    expect(result.current.page).toBe(1);
  });

  it('stays on the last page when the results shrink below the current one', () => {
    const { result, rerender } = renderPagination({ count: 25, pageSize: 10, resetKey: 'a' });
    act(() => result.current.setPage(3));

    rerender({ count: 15, pageSize: 10, resetKey: 'a' });

    expect(result.current.page).toBe(2);
    expect(result.current.pageCount).toBe(2);
  });

  it('has a first page, but no pages, with no results', () => {
    const { result } = renderPagination({ count: 0, pageSize: 10, resetKey: 'a' });

    expect(result.current.page).toBe(1);
    expect(result.current.pageCount).toBe(0);
  });
});
