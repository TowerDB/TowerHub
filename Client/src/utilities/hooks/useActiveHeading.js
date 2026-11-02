import { useEffect, useState } from 'react';
import { useTheme } from './useTheme';

// The id of the section being read: the last heading past the rail's level, or the first heading
// before any is. A last section too short to get there counts once `endRef`, at the end of the
// page, is on screen. Without IntersectionObserver, as in tests, it stays on the first heading.
export function useActiveHeading(headings, headingRefs, endRef) {
  const theme = useTheme();
  const { railTop } = theme.tokens.layout;
  const [reachedId, setReachedId] = useState(null);
  const [isAtEnd, setIsAtEnd] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const reached = new Set();
    // The margins stretch the screen from far above the page down to the line, so a heading stays
    // inside once it has scrolled off the top, however fast.
    const headingObserver = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          reached.add(target.id);
        }
        else {
          reached.delete(target.id);
        }
      });
      setReachedId(headings.findLast(({ id }) => reached.has(id))?.id ?? null);
    }, { rootMargin: `100000px 0px ${(railTop - 1) * 100}% 0px` });
    const endObserver = new IntersectionObserver(([entry]) => {
      setIsAtEnd(entry.isIntersecting);
    });

    headings.forEach(({ id }) => {
      headingObserver.observe(headingRefs.current.get(id));
    });
    endObserver.observe(endRef.current);

    return () => {
      headingObserver.disconnect();
      endObserver.disconnect();
    };
  }, [headings, headingRefs, endRef, railTop]);

  return isAtEnd ? headings.at(-1)?.id : reachedId ?? headings[0]?.id;
}
