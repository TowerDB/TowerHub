import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useHoverDelay } from './useHoverDelay';

function renderHover() {
  return renderHook(() => useHoverDelay(150, 250));
}

describe('useHoverDelay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('activates a target once the pointer has rested on it', () => {
    const { result } = renderHover();

    act(() => result.current.enter('eternals'));
    act(() => vi.advanceTimersByTime(149));
    expect(result.current.active).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.active).toBe('eternals');
  });

  it('activates nothing when the pointer only passes over targets', () => {
    const { result } = renderHover();

    act(() => result.current.enter('eternals'));
    act(() => vi.advanceTimersByTime(100));
    act(() => result.current.leave());
    act(() => result.current.enter('builds'));
    act(() => vi.advanceTimersByTime(100));
    expect(result.current.active).toBeNull();

    act(() => vi.advanceTimersByTime(50));
    expect(result.current.active).toBe('builds');
  });

  it('switches to another target at once while one is active', () => {
    const { result } = renderHover();

    act(() => result.current.enter('eternals'));
    act(() => vi.advanceTimersByTime(150));
    act(() => result.current.leave());
    act(() => result.current.enter('builds'));
    expect(result.current.active).toBe('builds');

    act(() => vi.advanceTimersByTime(250));
    expect(result.current.active).toBe('builds');
  });

  it('waits after the pointer leaves, and stays active if it comes back in time', () => {
    const { result } = renderHover();

    act(() => result.current.enter('eternals'));
    act(() => vi.advanceTimersByTime(150));
    act(() => result.current.leave());
    act(() => vi.advanceTimersByTime(200));
    act(() => result.current.enter('eternals'));
    act(() => vi.advanceTimersByTime(250));
    expect(result.current.active).toBe('eternals');

    act(() => result.current.leave());
    act(() => vi.advanceTimersByTime(249));
    expect(result.current.active).toBe('eternals');

    act(() => vi.advanceTimersByTime(1));
    expect(result.current.active).toBeNull();
  });

  it('opens at once, cancelling anything waiting', () => {
    const { result } = renderHover();

    act(() => result.current.enter('builds'));
    act(() => result.current.open('eternals'));
    expect(result.current.active).toBe('eternals');

    act(() => vi.advanceTimersByTime(150));
    expect(result.current.active).toBe('eternals');
  });

  it('closes at once, cancelling anything waiting', () => {
    const { result } = renderHover();

    act(() => result.current.enter('eternals'));
    act(() => vi.advanceTimersByTime(150));
    act(() => result.current.close());
    expect(result.current.active).toBeNull();

    act(() => result.current.enter('builds'));
    act(() => result.current.close());
    act(() => vi.advanceTimersByTime(150));
    expect(result.current.active).toBeNull();
  });
});
