import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { useActiveHeading } from './useActiveHeading';

const headings = [{ id: 'first' }, { id: 'second' }, { id: 'third' }];

function renderActiveHeading() {
  const headingRefs = { current: new Map(headings.map(({ id }) => [id, { id }])) };
  const endRef = { current: { id: 'end' } };

  return renderHook(() => useActiveHeading(headings, headingRefs, endRef), {
    wrapper: ThemeProvider,
  });
}

// Records each observer, so a test can report what crossed it: the headings', then the end's.
function stubIntersectionObserver() {
  const observers = [];
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) {
      this.callback = callback;
      this.disconnect = vi.fn();
      observers.push(this);
    }

    observe() {}
  });
  return observers;
}

function report(observer, states) {
  const entries = Object.entries(states)
    .map(([id, isIntersecting]) => ({ target: { id }, isIntersecting }));
  act(() => observer.callback(entries));
}

describe('useActiveHeading', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts on the first heading before any passes the line', () => {
    const observers = stubIntersectionObserver();
    const { result } = renderActiveHeading();

    report(observers[0], { first: false, second: false, third: false });

    expect(result.current).toBe('first');
  });

  it('follows the last heading past the line, in both directions', () => {
    const observers = stubIntersectionObserver();
    const { result } = renderActiveHeading();

    report(observers[0], { first: true, second: true });
    expect(result.current).toBe('second');

    report(observers[0], { second: false });
    expect(result.current).toBe('first');
  });

  it('marks the last heading at the end of the page, until the page scrolls back', () => {
    const observers = stubIntersectionObserver();
    const { result } = renderActiveHeading();

    report(observers[0], { first: true, second: true });
    report(observers[1], { end: true });
    expect(result.current).toBe('third');

    report(observers[1], { end: false });
    expect(result.current).toBe('second');
  });

  it('stops watching when unmounted', () => {
    const observers = stubIntersectionObserver();
    const { unmount } = renderActiveHeading();

    unmount();

    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(observers[1].disconnect).toHaveBeenCalled();
  });

  it('stays on the first heading without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { result } = renderActiveHeading();

    expect(result.current).toBe('first');
  });
});
