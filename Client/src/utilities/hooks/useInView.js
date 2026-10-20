import { useCallback, useState } from 'react';

// A callback ref, and whether its element has scrolled into view yet. Once it has, it stays true.
// Without IntersectionObserver, as in tests, the element counts as in view from the start.
export default function useInView() {
  const [isInView, setIsInView] = useState(typeof IntersectionObserver === 'undefined');

  const ref = useCallback((element) => {
    if (isInView) {
      return undefined;
    }

    // The margin waits until the element is a little way up the screen, so its entrance is seen.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsInView(true);
      }
    }, { rootMargin: '0px 0px -10% 0px' });
    observer.observe(element);

    return () => observer.disconnect();
  }, [isInView]);

  return [ref, isInView];
}
