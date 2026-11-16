import { useEffect, useState } from 'react';
import { useTheme } from './useTheme';

// The id of the section being read: the last heading above the rail's line, or the first heading
// before any is. Over the last stretch of the page the line slides down to the bottom of the
// screen, so sections too short to ever reach the rail are still picked one by one, in order.
export function useActiveHeading(headings, headingRefs) {
  const theme = useTheme();
  const { railTop } = theme.tokens.layout;
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    function update() {
      const height = window.innerHeight;
      const rail = railTop * height;
      const remaining = document.documentElement.scrollHeight - height - window.scrollY;
      const slide = Math.min(1, Math.max(0, 1 - remaining / (height - rail)));
      const line = rail + (height - rail) * slide;
      const reached = headings.findLast(({ id }) => (
        headingRefs.current.get(id)?.getBoundingClientRect().top <= line
      ));

      setActiveId((reached ?? headings[0])?.id);
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [headings, headingRefs, railTop]);

  return activeId ?? headings[0]?.id;
}
