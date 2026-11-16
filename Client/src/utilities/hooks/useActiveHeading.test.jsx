import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../components/providers/ThemeProvider';
import { useActiveHeading } from './useActiveHeading';

const headings = [{ id: 'first' }, { id: 'second' }, { id: 'third' }];

// A 1000px screen on a 3000px page, with each heading's top given in page pixels.
function renderActiveHeading(tops) {
  const headingRefs = {
    current: new Map(headings.map(({ id }) => [id, {
      getBoundingClientRect: () => ({ top: tops[id] - window.scrollY }),
    }])),
  };

  vi.stubGlobal('innerHeight', 1000);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(3000);

  return renderHook(() => useActiveHeading(headings, headingRefs), { wrapper: ThemeProvider });
}

function scrollTo(y) {
  vi.stubGlobal('scrollY', y);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
}

describe('useActiveHeading', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('starts on the first heading before any passes the line', () => {
    vi.stubGlobal('scrollY', 0);
    const { result } = renderActiveHeading({ first: 900, second: 1500, third: 2500 });

    expect(result.current).toBe('first');
  });

  it('follows the last heading past the line, in both directions', () => {
    vi.stubGlobal('scrollY', 0);
    const { result } = renderActiveHeading({ first: 100, second: 1500, third: 2900 });

    scrollTo(1400);
    expect(result.current).toBe('second');

    scrollTo(0);
    expect(result.current).toBe('first');
  });

  it('picks short final sections one at a time as the page nears its end', () => {
    vi.stubGlobal('scrollY', 0);
    const { result } = renderActiveHeading({ first: 100, second: 2500, third: 2800 });

    scrollTo(1500);
    expect(result.current).toBe('first');

    scrollTo(1800);
    expect(result.current).toBe('second');

    scrollTo(2000);
    expect(result.current).toBe('third');
  });

  it('stops listening when unmounted', () => {
    vi.stubGlobal('scrollY', 0);
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderActiveHeading({ first: 100, second: 1500, third: 2900 });

    unmount();

    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
