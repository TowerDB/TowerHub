import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from './useDebouncedValue';

function renderDebounced(value) {
  return renderHook(({ value }) => useDebouncedValue(value, 250), { initialProps: { value } });
}

describe('useDebouncedValue', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts at the value it\'s given', () => {
    const { result } = renderDebounced('a');

    expect(result.current).toBe('a');
  });

  it('takes up a new value once it has been still for the delay', () => {
    const { result, rerender } = renderDebounced('a');

    rerender({ value: 'b' });
    act(() => vi.advanceTimersByTime(249));
    expect(result.current).toBe('a');

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe('b');
  });

  it('waits out changes in quick succession, then takes up only the last', () => {
    const { result, rerender } = renderDebounced('a');

    rerender({ value: 'b' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ value: 'c' });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe('a');

    act(() => vi.advanceTimersByTime(50));
    expect(result.current).toBe('c');
  });
});
