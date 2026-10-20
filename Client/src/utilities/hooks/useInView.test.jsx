import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useInView } from './useInView';

function Watched() {
  const [ref, isInView] = useInView();

  return <div ref={ref}>{isInView ? 'In view' : 'Out of view'}</div>;
}

// Records each observer, so a test can report its element scrolling in.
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

describe('useInView', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('turns true once the element scrolls into view, then stops watching', () => {
    const observers = stubIntersectionObserver();
    render(<Watched />);

    act(() => observers[0].callback([{ isIntersecting: false }]));
    expect(screen.getByText('Out of view')).toBeInTheDocument();

    act(() => observers[0].callback([{ isIntersecting: true }]));
    expect(screen.getByText('In view')).toBeInTheDocument();
    expect(observers[0].disconnect).toHaveBeenCalled();
    expect(observers).toHaveLength(1);
  });

  it('counts the element as in view without IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<Watched />);

    expect(screen.getByText('In view')).toBeInTheDocument();
  });
});
